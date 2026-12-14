import { Pool } from "pg";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import type { DemoContext } from "@/types/domain";

export type MemberRow = { id: string; display_name: string; avatar_seed: string; initial_credits: number };
export type RequestContext = { workspaceId: string; activeMemberId: string };
type OfferRow = { id: string; workspace_id: string; mentor_id: string; title: string; category: string; level: string; duration_minutes: number; credit_cost: number; description: string; created_at: string };
type SlotRow = { id: string; offer_id: string; starts_at: string; ends_at: string };
type MutationResult = Record<string, unknown>;

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

function iso(value: Date | number): string { return new Date(value).toISOString(); }
function hashToken(token: string): string { return createHash("sha256").update(token).digest("hex"); }
function nowIso() { return iso(new Date()); }

async function transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    try { await client.query("ROLLBACK"); } catch {}
    throw error;
  } finally {
    client.release();
  }
}

function positional(text: string): string {
  let i = 0;
  return text.replace(/\?/g, () => `$${++i}`);
}
async function query(client: PoolClient | Pool, text: string, params?: unknown[]): Promise<unknown[]> {
  const result = await client.query(positional(text), params);
  return result.rows;
}
async function row(client: PoolClient | Pool, text: string, params?: unknown[]): Promise<unknown> {
  const result = await client.query(positional(text), params);
  return result.rows[0];
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS workspaces (
  id TEXT PRIMARY KEY,
  active_member_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS demo_sessions (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_demo_sessions_workspace ON demo_sessions(workspace_id);
CREATE TABLE IF NOT EXISTS members (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  avatar_seed TEXT NOT NULL,
  initial_credits INTEGER NOT NULL DEFAULT 10 CHECK(initial_credits = 10),
  created_at TEXT NOT NULL,
  UNIQUE(workspace_id, id)
);
CREATE TABLE IF NOT EXISTS credit_accounts (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  account_key TEXT NOT NULL,
  member_id TEXT REFERENCES members(id),
  account_type TEXT NOT NULL CHECK(account_type IN ('MEMBER','ESCROW','RESERVE','ISSUANCE')),
  created_at TEXT NOT NULL,
  UNIQUE(workspace_id, account_key),
  UNIQUE(workspace_id, id)
);
CREATE TABLE IF NOT EXISTS offers (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  mentor_id TEXT NOT NULL REFERENCES members(id),
  title TEXT NOT NULL CHECK(length(title) BETWEEN 3 AND 80),
  category TEXT NOT NULL CHECK(length(category) BETWEEN 2 AND 40),
  level TEXT NOT NULL CHECK(level IN ('Beginner','Intermediate','Advanced')),
  duration_minutes INTEGER NOT NULL CHECK(duration_minutes IN (30,60)),
  credit_cost INTEGER NOT NULL CHECK(credit_cost BETWEEN 1 AND 5),
  description TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  UNIQUE(workspace_id, id)
);
CREATE INDEX IF NOT EXISTS idx_offers_workspace_category_level ON offers(workspace_id,category,level);
CREATE INDEX IF NOT EXISTS idx_offers_workspace_mentor ON offers(workspace_id,mentor_id);
CREATE TABLE IF NOT EXISTS slots (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  offer_id TEXT NOT NULL REFERENCES offers(id) ON DELETE CASCADE,
  starts_at TEXT NOT NULL,
  ends_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  CHECK(ends_at > starts_at),
  UNIQUE(workspace_id, id)
);
CREATE INDEX IF NOT EXISTS idx_slots_offer_start ON slots(workspace_id,offer_id,starts_at);
CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  booking_code TEXT NOT NULL UNIQUE,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  offer_id TEXT NOT NULL REFERENCES offers(id),
  slot_id TEXT NOT NULL REFERENCES slots(id),
  learner_id TEXT NOT NULL REFERENCES members(id),
  mentor_id TEXT NOT NULL REFERENCES members(id),
  starts_at TEXT NOT NULL,
  ends_at TEXT NOT NULL,
  credits INTEGER NOT NULL CHECK(credits BETWEEN 1 AND 5),
  status TEXT NOT NULL CHECK(status IN ('BOOKED','CANCELLED','COMPLETED')),
  refund_credits INTEGER NOT NULL DEFAULT 0 CHECK(refund_credits >= 0),
  booked_at TEXT NOT NULL,
  cancelled_at TEXT,
  completed_at TEXT,
  CHECK(learner_id <> mentor_id),
  UNIQUE(workspace_id,id)
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_active_booking_per_slot ON bookings(workspace_id,slot_id) WHERE status='BOOKED';
CREATE INDEX IF NOT EXISTS idx_bookings_learner_start ON bookings(workspace_id,learner_id,status,starts_at);
CREATE INDEX IF NOT EXISTS idx_bookings_mentor_start ON bookings(workspace_id,mentor_id,status,starts_at);
CREATE TABLE IF NOT EXISTS ledger_transactions (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  booking_id TEXT REFERENCES bookings(id),
  transaction_type TEXT NOT NULL,
  description TEXT NOT NULL,
  idempotency_key TEXT,
  created_at TEXT NOT NULL,
  UNIQUE(workspace_id,idempotency_key)
);
CREATE INDEX IF NOT EXISTS idx_ledger_tx_workspace_created ON ledger_transactions(workspace_id,created_at DESC);
CREATE TABLE IF NOT EXISTS ledger_entries (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  transaction_id TEXT NOT NULL REFERENCES ledger_transactions(id) ON DELETE CASCADE,
  account_id TEXT NOT NULL REFERENCES credit_accounts(id),
  delta_credits INTEGER NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ledger_entries_account ON ledger_entries(workspace_id,account_id,created_at DESC);
CREATE TABLE IF NOT EXISTS ratings (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  booking_id TEXT NOT NULL REFERENCES bookings(id),
  offer_id TEXT NOT NULL REFERENCES offers(id),
  learner_id TEXT NOT NULL REFERENCES members(id),
  score INTEGER NOT NULL CHECK(score BETWEEN 1 AND 5),
  created_at TEXT NOT NULL,
  UNIQUE(booking_id)
);
CREATE INDEX IF NOT EXISTS idx_ratings_offer ON ratings(workspace_id,offer_id);
CREATE TABLE IF NOT EXISTS mutation_results (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  idempotency_key TEXT NOT NULL,
  operation TEXT NOT NULL,
  result_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(workspace_id,idempotency_key)
);
`;

export const db = {
  query,
  row,
  transaction,
};

export function initDatabase(): Promise<void> {
  return pool.query(SCHEMA).then(() => undefined);
}

export class DomainError extends Error {
  code: string;
  status: number;
  details?: unknown;
  constructor(code: string, message: string, status = 422, details?: unknown) {
    super(message); this.name = "DomainError"; this.code = code; this.status = status; this.details = details;
  }
}

async function accountId(client: PoolClient | Pool, workspaceId: string, accountKey: string): Promise<string> {
  const r = await row(client, "SELECT id FROM credit_accounts WHERE workspace_id=? AND account_key=?", [workspaceId, accountKey]) as {id:string}|undefined;
  if (!r) throw new DomainError("ACCOUNT_NOT_FOUND", "A required credit account could not be found.", 500);
  return r.id;
}

async function recordLedger(client: PoolClient, workspaceId: string, type: string, description: string, bookingId: string | null, entries: {accountKey:string;delta:number}[], idempotencyKey: string | null = null): Promise<string> {
  const total = entries.reduce((sum, entry) => sum + entry.delta, 0);
  if (total !== 0) throw new DomainError("LEDGER_UNBALANCED", "The credit transaction did not balance. No changes were saved.", 500);
  const txId = randomUUID(); const now = nowIso();
  await client.query(`INSERT INTO ledger_transactions(id,workspace_id,booking_id,transaction_type,description,idempotency_key,created_at)
    VALUES($1,$2,$3,$4,$5,$6,$7)`, [txId,workspaceId,bookingId,type,description,idempotencyKey,now]);
  const insert = client.query.bind(client);
  for (const entry of entries) {
    if (entry.delta === 0) continue;
    const aid = await accountId(client, workspaceId, entry.accountKey);
    await client.query(`INSERT INTO ledger_entries(id,workspace_id,transaction_id,account_id,delta_credits,created_at) VALUES($1,$2,$3,$4,$5,$6)`,
      [randomUUID(),workspaceId,txId,aid,entry.delta,now]);
  }
  return txId;
}

function saveMutationSql(workspaceId: string, key: string, operation: string, result: MutationResult): string {
  return `INSERT INTO mutation_results(id,workspace_id,idempotency_key,operation,result_json,created_at) VALUES($1,$2,$3,$4,$5,$6)`;
}

async function previousMutation(client: PoolClient, workspaceId: string, key: string, operation: string): Promise<MutationResult | null> {
  const r = await row(client, "SELECT operation,result_json FROM mutation_results WHERE workspace_id=$1 AND idempotency_key=$2", [workspaceId,key]) as {operation:string;result_json:string}|undefined;
  if (!r) return null;
  if (r.operation !== operation) throw new DomainError("IDEMPOTENCY_KEY_REUSED", "This request key was already used for another action.", 409);
  return JSON.parse(r.result_json) as MutationResult;
}

const memberNames = [
  ["Priya Sharma","priya"],["Aarav Mehta","aarav"],["Isha Patel","isha"],
  ["Kabir Joshi","kabir"],["Mira Shah","mira"],["Dev Malhotra","dev"],
] as const;
const offerSeeds = [
  {title:"Python Fundamentals",category:"Programming",level:"Beginner",duration:60,cost:3,mentor:1,description:"Build a confident foundation in Python through practical examples and small exercises."},
  {title:"UI Design with Figma",category:"Design",level:"Beginner",duration:60,cost:3,mentor:2,description:"Learn frames, components and the foundations of a thoughtful interface."},
  {title:"Speak with Confidence",category:"Communication",level:"Intermediate",duration:30,cost:2,mentor:4,description:"Practice clear communication, presentation structure and confident delivery."},
  {title:"Excel Essentials",category:"Productivity",level:"Beginner",duration:30,cost:2,mentor:5,description:"Work faster with formulas, sorting, tables and everyday spreadsheet skills."},
  {title:"Statistics Made Simple",category:"Mathematics",level:"Intermediate",duration:60,cost:4,mentor:3,description:"Understand distributions, averages and the intuition behind common statistics."},
  {title:"Guitar Chords for Beginners",category:"Music",level:"Beginner",duration:30,cost:2,mentor:1,description:"Learn foundational chords and build a simple daily practice routine."},
  {title:"Design Systems 101",category:"Design",level:"Advanced",duration:60,cost:4,mentor:2,description:"Explore reusable components, tokens and consistent interface patterns."},
  {title:"Resume that Gets Read",category:"Career",level:"Intermediate",duration:30,cost:2,mentor:4,description:"Improve structure, clarity and storytelling in your resume."},
  {title:"JavaScript Foundations",category:"Programming",level:"Beginner",duration:60,cost:4,mentor:5,description:"Understand variables, functions, arrays and the browser runtime."},
  {title:"Calculus, Visualized",category:"Mathematics",level:"Advanced",duration:60,cost:5,mentor:3,description:"Build intuition for limits, derivatives and integrals with visual reasoning."},
  {title:"Interview Practice",category:"Career",level:"Intermediate",duration:30,cost:3,mentor:4,description:"Practice common interview questions and structure stronger answers."},
  {title:"Excel Shortcuts Clinic",category:"Productivity",level:"Beginner",duration:30,cost:1,mentor:5,description:"A focused walkthrough of useful shortcuts and small workflow improvements."},
] as const;

type SeedIds = { members:string[]; offers:string[]; slots:Record<string,string[]> };
async function seedWorkspace(client: PoolClient, workspaceId: string) {
  const now = new Date(); const nowIso = iso(now);
  await client.query("INSERT INTO workspaces(id,active_member_id,created_at,updated_at) VALUES($1,$2,$3,$4)", [workspaceId,null,nowIso,nowIso]);
  const members: string[] = [];
  for (const [name,seed] of memberNames) {
    const id=randomUUID(); members.push(id);
    await client.query("INSERT INTO members(id,workspace_id,display_name,avatar_seed,initial_credits,created_at) VALUES($1,$2,$3,$4,10,$5)", [id,workspaceId,name,seed,nowIso]);
  }
  await client.query("UPDATE workspaces SET active_member_id=$1 WHERE id=$2", [members[0],workspaceId]);
  for (const key of ["system:escrow","system:reserve","system:issuance"]) {
    await client.query("INSERT INTO credit_accounts(id,workspace_id,account_key,member_id,account_type,created_at) VALUES($1,$2,$3,null,$4,$5)", [randomUUID(),workspaceId,key,key==="system:escrow"?"ESCROW":key==="system:reserve"?"RESERVE":"ISSUANCE",nowIso]);
  }
  members.forEach((memberId,index)=>{
    void client.query("INSERT INTO credit_accounts(id,workspace_id,account_key,member_id,account_type,created_at) VALUES($1,$2,$3,$4,'MEMBER',$5)", [randomUUID(),workspaceId,`member:${memberId}`,memberId,nowIso]);
    void recordLedger(client,workspaceId,"INITIAL_GRANT",`Starting grant for ${memberNames[index][0]}`,null,[{accountKey:`member:${memberId}`,delta:10},{accountKey:"system:issuance",delta:-10}]);
  });

  const offerIds: string[]=[]; const slotMap: Record<string,string[]>={};
  offerSeeds.forEach((seed,index)=>{
    const id=randomUUID();offerIds.push(id);
    void client.query(`INSERT INTO offers(id,workspace_id,mentor_id,title,category,level,duration_minutes,credit_cost,description,created_at)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`, [id,workspaceId,members[seed.mentor],seed.title,seed.category,seed.level,seed.duration,seed.cost,seed.description,nowIso]);
    slotMap[String(index)]=[];
    const days=index===4||index===5?[2,4]:index===11?[3]:[1,3,5];
    for(const day of days){
      const date=new Date(now.getTime()+day*24*60*60*1000); const hour=(index===4||index===5?11:9+(index%6))+(day===3?1:0);
      date.setHours(hour,index===5&&day===2?30:0,0,0);
      const starts=iso(date);const ends=iso(date.getTime()+seed.duration*60*1000);const slotId=randomUUID();
      void client.query("INSERT INTO slots(id,workspace_id,offer_id,starts_at,ends_at,created_at) VALUES($1,$2,$3,$4,$5,$6)", [slotId,workspaceId,id,starts,ends,nowIso]);
      slotMap[String(index)].push(slotId);
    }
  });

  const startedSlot=randomUUID(); const startedAt=new Date(now.getTime()-25*60*1000); const startedEnd=new Date(startedAt.getTime()+60*60*1000);
  void client.query("INSERT INTO slots(id,workspace_id,offer_id,starts_at,ends_at,created_at) VALUES($1,$2,$3,$4,$5,$6)", [startedSlot,workspaceId,offerIds[0],iso(startedAt),iso(startedEnd),nowIso]);
  const addBooking=async(input:{offerIndex:number;slotId:string;learner:number;credits:number;status?:string;codeLabel:string})=>{
    const offer= await row(client, "SELECT * FROM offers WHERE id=$1", [offerIds[input.offerIndex]]) as OfferRow;
    const slot= await row(client, "SELECT * FROM slots WHERE id=$1", [input.slotId]) as SlotRow;
    const bookingId=randomUUID(); const code=`SS-${input.codeLabel}-${randomBytes(2).toString("hex").toUpperCase()}`; const status=input.status||"BOOKED";
    await client.query(`INSERT INTO bookings(id,booking_code,workspace_id,offer_id,slot_id,learner_id,mentor_id,starts_at,ends_at,credits,status,refund_credits,booked_at,completed_at)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,0,$12,$13)`, [bookingId,code,workspaceId,offer.id,slot.id,members[input.learner],offer.mentor_id,slot.starts_at,slot.ends_at,input.credits,status,nowIso,status==="COMPLETED"?nowIso:null]);
    await recordLedger(client,workspaceId,"BOOKING",`Booked ${offer.title}`,bookingId,[{accountKey:`member:${members[input.learner]}`,delta:-input.credits},{accountKey:"system:escrow",delta:input.credits}]);
    if(status==="COMPLETED") await recordLedger(client,workspaceId,"EARNING",`Completed ${offer.title}`,bookingId,[{accountKey:"system:escrow",delta:-input.credits},{accountKey:`member:${offer.mentor_id}`,delta:input.credits}]);
    return bookingId;
  };
  const partialSlot=randomUUID(); const partialStart=new Date(now.getTime()+45*60*1000);
  void client.query("INSERT INTO slots(id,workspace_id,offer_id,starts_at,ends_at,created_at) VALUES($1,$2,$3,$4,$5,$6)", [partialSlot,workspaceId,offerIds[1],iso(partialStart),iso(partialStart.getTime()+60*60*1000),nowIso]);
  const laterSlot=randomUUID(); const laterStart=new Date(now.getTime()+5*60*60*1000);
  void client.query("INSERT INTO slots(id,workspace_id,offer_id,starts_at,ends_at,created_at) VALUES($1,$2,$3,$4,$5,$6)", [laterSlot,workspaceId,offerIds[0],iso(laterStart),iso(laterStart.getTime()+60*60*1000),nowIso]);
  await addBooking({offerIndex:0,slotId:startedSlot,learner:4,credits:3,codeLabel:"START"});
  await addBooking({offerIndex:1,slotId:partialSlot,learner:4,credits:3,codeLabel:"LATE"});
  await addBooking({offerIndex:0,slotId:laterSlot,learner:4,credits:2,codeLabel:"FULL"});
  await addBooking({offerIndex:1,slotId:slotMap["1"][0],learner:3,credits:1,codeLabel:"CAP1"});
  await addBooking({offerIndex:2,slotId:slotMap["2"][0],learner:3,credits:1,codeLabel:"CAP2"});
  await addBooking({offerIndex:3,slotId:slotMap["3"][0],learner:3,credits:1,codeLabel:"CAP3"});
  await addBooking({offerIndex:4,slotId:slotMap["4"][0],learner:5,credits:2,codeLabel:"OVER"});
  await addBooking({offerIndex:11,slotId:slotMap["11"][0],learner:1,credits:1,codeLabel:"FULLY"});
  const historicalSlot=randomUUID();const historicalStart=new Date(now.getTime()-2*24*60*60*1000);historicalStart.setHours(12,0,0,0);
  void client.query("INSERT INTO slots(id,workspace_id,offer_id,starts_at,ends_at,created_at) VALUES($1,$2,$3,$4,$5,$6)", [historicalSlot,workspaceId,offerIds[6],iso(historicalStart),iso(historicalStart.getTime()+3600000),nowIso]);
  const completedId=await addBooking({offerIndex:6,slotId:historicalSlot,learner:1,credits:2,status:"COMPLETED",codeLabel:"DONE"});
  await client.query("INSERT INTO ratings(id,workspace_id,booking_id,offer_id,learner_id,score,created_at) VALUES($1,$2,$3,$4,$5,$6,$7)", [randomUUID(),workspaceId,completedId,offerIds[6],members[1],5,nowIso]);
}

async function seedWorkspaceIntoExisting(client: PoolClient, workspaceId:string){
  const now=new Date();const nowIso=iso(now);
  const members:string[]=[];
  for(const [name,seed] of memberNames){const id=randomUUID();members.push(id);await client.query("INSERT INTO members(id,workspace_id,display_name,avatar_seed,initial_credits,created_at) VALUES($1,$2,$3,$4,10,$5)", [id,workspaceId,name,seed,nowIso]);}
  await client.query("UPDATE workspaces SET active_member_id=$1 WHERE id=$2", [members[0],workspaceId]);
  for(const [key,type] of [["system:escrow","ESCROW"],["system:reserve","RESERVE"],["system:issuance","ISSUANCE"]] as const)await client.query("INSERT INTO credit_accounts(id,workspace_id,account_key,member_id,account_type,created_at) VALUES($1,$2,$3,null,$4,$5)", [randomUUID(),workspaceId,key,null,type,nowIso]);
  members.forEach((id,i)=>{void client.query("INSERT INTO credit_accounts(id,workspace_id,account_key,member_id,account_type,created_at) VALUES($1,$2,$3,$4,'MEMBER',$5)", [randomUUID(),workspaceId,`member:${id}`,id,nowIso]);void recordLedger(client,workspaceId,"INITIAL_GRANT",`Starting grant for ${memberNames[i][0]}`,null,[{accountKey:`member:${id}`,delta:10},{accountKey:"system:issuance",delta:-10}]);});
  const offerIds:string[]=[];const slotMap:Record<string,string[]>={};
  offerSeeds.forEach((seed,index)=>{const id=randomUUID();offerIds.push(id);void client.query("INSERT INTO offers(id,workspace_id,mentor_id,title,category,level,duration_minutes,credit_cost,description,created_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)", [id,workspaceId,members[seed.mentor],seed.title,seed.category,seed.level,seed.duration,seed.cost,seed.description,nowIso]);slotMap[String(index)]=[];const days=index===4||index===5?[2,4]:index===11?[3]:[1,3,5];for(const day of days){const d=new Date(now.getTime()+day*86400000);const hour=(index===4||index===5?11:9+(index%6))+(day===3?1:0);d.setHours(hour,index===5&&day===2?30:0,0,0);const sid=randomUUID();void client.query("INSERT INTO slots(id,workspace_id,offer_id,starts_at,ends_at,created_at) VALUES($1,$2,$3,$4,$5,$6)", [sid,workspaceId,id,iso(d),iso(d.getTime()+seed.duration*60000),nowIso]);slotMap[String(index)].push(sid);}});
  const add=async(index:number,slotId:string,learner:number,credits:number,status="BOOKED",label="FIX")=>{const offer= await row(client, "SELECT * FROM offers WHERE id=$1", [offerIds[index]]) as OfferRow;const slot= await row(client, "SELECT * FROM slots WHERE id=$1", [slotId]) as SlotRow;const id=randomUUID();await client.query("INSERT INTO bookings(id,booking_code,workspace_id,offer_id,slot_id,learner_id,mentor_id,starts_at,ends_at,credits,status,refund_credits,booked_at,completed_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,0,$12,$13)", [id,`SS-${label}-${randomBytes(2).toString("hex").toUpperCase()}`,workspaceId,offer.id,slot.id,members[learner],offer.mentor_id,slot.starts_at,slot.ends_at,credits,status,nowIso,status==="COMPLETED"?nowIso:null]);await recordLedger(client,workspaceId,"BOOKING",`Booked ${offer.title}`,id,[{accountKey:`member:${members[learner]}`,delta:-credits},{accountKey:"system:escrow",delta:credits}]);if(status==="COMPLETED")await recordLedger(client,workspaceId,"EARNING",`Completed ${offer.title}`,id,[{accountKey:"system:escrow",delta:-credits},{accountKey:`member:${offer.mentor_id}`,delta:credits}]);return id;};
  const started=randomUUID();const startedAt=new Date(now.getTime()-25*60000);void client.query("INSERT INTO slots(id,workspace_id,offer_id,starts_at,ends_at,created_at) VALUES($1,$2,$3,$4,$5,$6)", [started,workspaceId,offerIds[0],iso(startedAt),iso(startedAt.getTime()+60*60000),nowIso]);await add(0,started,4,3,"BOOKED","START");
  const partial=randomUUID();const pStart=new Date(now.getTime()+45*60000);void client.query("INSERT INTO slots(id,workspace_id,offer_id,starts_at,ends_at,created_at) VALUES($1,$2,$3,$4,$5,$6)", [partial,workspaceId,offerIds[1],iso(pStart),iso(pStart.getTime()+60*60000),nowIso]);await add(1,partial,4,3,"BOOKED","LATE");
  const full=randomUUID();const fStart=new Date(now.getTime()+5*3600000);void client.query("INSERT INTO slots(id,workspace_id,offer_id,starts_at,ends_at,created_at) VALUES($1,$2,$3,$4,$5,$6)", [full,workspaceId,offerIds[0],iso(fStart),iso(fStart.getTime()+60*60000),nowIso]);await add(0,full,4,2,"BOOKED","FULL");
  await add(1,slotMap["1"][0],3,1,"BOOKED","CAP1");await add(2,slotMap["2"][0],3,1,"BOOKED","CAP2");await add(3,slotMap["3"][0],3,1,"BOOKED","CAP3");
  await add(4,slotMap["4"][0],5,2,"BOOKED","OVER");await add(11,slotMap["11"][0],1,1,"BOOKED","FULLY");
  const hist=randomUUID();const hStart=new Date(now.getTime()-2*86400000);hStart.setHours(12,0,0,0);void client.query("INSERT INTO slots(id,workspace_id,offer_id,starts_at,ends_at,created_at) VALUES($1,$2,$3,$4,$5,$6)", [hist,workspaceId,offerIds[6],iso(hStart),iso(hStart.getTime()+3600000),nowIso]);const done=await add(6,hist,1,2,"COMPLETED","DONE");await client.query("INSERT INTO ratings(id,workspace_id,booking_id,offer_id,learner_id,score,created_at) VALUES($1,$2,$3,$4,$5,$6,$7)", [randomUUID(),workspaceId,done,offerIds[6],members[1],5,nowIso]);
}

export async function ensureDemoSession(rawToken?: string | null): Promise<{ token: string; context: DemoContext | null }> {
  const now= new Date();
  if(rawToken){
    const existing=await row(pool, "SELECT workspace_id,expires_at FROM demo_sessions WHERE token_hash=$1", [hashToken(rawToken)]) as {workspace_id:string;expires_at:string}|undefined;
    if(existing&&new Date(existing.expires_at).getTime()>now.getTime()) return {token:rawToken,context:await getDemoContext(existing.workspace_id)!};
  }
  const token=randomBytes(32).toString("base64url");const workspaceId=randomUUID();const sessionId=randomUUID();
  await transaction(async (client)=>{
    await seedWorkspace(client,workspaceId);
    await client.query("INSERT INTO demo_sessions(id,token_hash,workspace_id,expires_at,created_at) VALUES($1,$2,$3,$4,$5)", [sessionId,hashToken(token),workspaceId,iso(now.getTime()+60*24*60*60*1000),iso(now)]);
  });
  return {token,context:await getDemoContext(workspaceId)!};
}
export async function getWorkspaceByToken(token?: string | null): Promise<string | null> {
  if(!token)return null;
  const row_ = await row(pool, "SELECT workspace_id,expires_at FROM demo_sessions WHERE token_hash=$1", [hashToken(token)]) as {workspace_id:string;expires_at:string}|undefined;
  return row_&&new Date(row_.expires_at).getTime()>Date.now()?row_.workspace_id:null;
}
export async function getDemoContext(workspaceId:string){
  const workspace=await row(pool, "SELECT id,active_member_id FROM workspaces WHERE id=$1", [workspaceId]) as {id:string;active_member_id:string}|undefined;
  if(!workspace)return null;
  const members=await query(pool, "SELECT id,display_name,avatar_seed,initial_credits FROM members WHERE workspace_id=$1 ORDER BY created_at,id", [workspaceId]) as MemberRow[];
  return {workspaceId,activeMemberId:workspace.active_member_id,members};
}
export async function setActiveMember(workspaceId:string,memberId:string){
  const member=await row(pool, "SELECT id FROM members WHERE workspace_id=$1 AND id=$2", [workspaceId,memberId]);
  if(!member)throw new DomainError("MEMBER_NOT_IN_WORKSPACE","That demo member is not part of this local workspace.",403);
  await query(pool, "UPDATE workspaces SET active_member_id=$1,updated_at=$2 WHERE id=$3", [memberId,iso(new Date()),workspaceId]);
  return await getDemoContext(workspaceId);
}
export async function resetWorkspace(workspaceId:string){
  await transaction(async (client)=>{
    for(const table of ["ratings","ledger_entries","ledger_transactions","mutation_results","bookings","slots","offers","credit_accounts","members"]) await client.query(`DELETE FROM ${table} WHERE workspace_id=$1`, [workspaceId]);
    await client.query("UPDATE workspaces SET active_member_id=NULL,updated_at=$1 WHERE id=$2", [iso(new Date()),workspaceId]);
    await seedWorkspaceIntoExisting(client,workspaceId);
  });
  return await getDemoContext(workspaceId);
}

export async function listOffers(workspaceId:string,activeMemberId:string,params:URLSearchParams){
  const mine=params.get("mine")==="true";const search=(params.get("search")||"").trim().toLowerCase();const category=params.get("category")||"all";const level=params.get("level")||"all";const sortBy=params.get("sortBy")||"rating";const order=params.get("order")==="asc"?1:-1;const now=iso(new Date());
  const rows=await query(pool,`SELECT o.*,m.display_name AS mentor_name,
    (SELECT AVG(r.score) FROM ratings r WHERE r.offer_id=o.id) AS rating_average,
    (SELECT COUNT(*) FROM ratings r WHERE r.offer_id=o.id) AS rating_count,
    (SELECT COUNT(*) FROM slots s WHERE s.offer_id=o.id AND s.starts_at>$1 AND NOT EXISTS(SELECT 1 FROM bookings b WHERE b.slot_id=s.id AND b.status='BOOKED')) AS open_slot_count
    FROM offers o JOIN members m ON m.id=o.mentor_id WHERE o.workspace_id=$2`, [now,workspaceId]) as any[];
  let filtered=rows;
  if(mine)filtered=filtered.filter(o=>o.mentor_id===activeMemberId);
  if(search)filtered=filtered.filter(o=>o.title.toLowerCase().includes(search)||o.mentor_name.toLowerCase().includes(search));
  if(category!=="all")filtered=filtered.filter(o=>o.category===category);
  if(level!=="all")filtered=filtered.filter(o=>o.level===level);
  filtered.sort((a,b)=>{const av=sortBy==="creditCost"?a.credit_cost:(a.rating_average??0);const bv=sortBy==="creditCost"?b.credit_cost:(b.rating_average??0);return(av-bv)*order;});
  const offers=filtered.map(o=>({...o,rating_average:o.rating_average===null?null:Number(o.rating_average),rating_count:Number(o.rating_count),open_slot_count:Number(o.open_slot_count),fully_booked:Number(o.open_slot_count)===0,is_own_offer:o.mentor_id===activeMemberId,slots:[]}));
  const categories=await query(pool,"SELECT DISTINCT category FROM offers WHERE workspace_id=$1 ORDER BY category", [workspaceId]) as {category:string}[];
  return {offers,total:offers.length,categories:categories.map(x=>x.category)};
}
export async function getOffer(workspaceId:string,activeMemberId:string,id:string){
  const offer=await row(pool,`SELECT o.*,m.display_name AS mentor_name,(SELECT AVG(score) FROM ratings WHERE offer_id=o.id) AS rating_average,(SELECT COUNT(*) FROM ratings WHERE offer_id=o.id) AS rating_count FROM offers o JOIN members m ON m.id=o.mentor_id WHERE o.workspace_id=$1 AND o.id=$2`, [workspaceId,id]) as any;
  if(!offer)throw new DomainError("OFFER_NOT_FOUND","This skill offer could not be found.",404);
  const slots=await query(pool,`SELECT s.id,s.starts_at,s.ends_at FROM slots s WHERE s.workspace_id=$1 AND s.offer_id=$2 AND s.starts_at>$3 AND NOT EXISTS(SELECT 1 FROM bookings b WHERE b.workspace_id=$1 AND b.slot_id=s.id AND b.status='BOOKED') ORDER BY s.starts_at`, [workspaceId,id,iso(new Date())]) as any[];
  return {...offer,rating_average:offer.rating_average===null?null:Number(offer.rating_average),rating_count:Number(offer.rating_count),slots,open_slot_count:slots.length,fully_booked:slots.length===0,is_own_offer:offer.mentor_id===activeMemberId};
}
export async function createOffer(workspaceId:string,activeMemberId:string,data:{title:string;category:string;level:string;durationMinutes:number;creditCost:number;description:string;slots:string[]}){
  const now=Date.now();if(!data.slots.length)throw new DomainError("AT_LEAST_ONE_SLOT_REQUIRED","Add at least one available time slot.");
  const parsed=data.slots.map(s=>new Date(s));if(parsed.some(d=>!Number.isFinite(d.getTime())||d.getTime()<=now||d.getTime()>now+7*86400000))throw new DomainError("SLOT_OUTSIDE_NEXT_SEVEN_DAYS","Choose future times within the next seven days.");
  return await transaction(async (client)=>{
    const id=randomUUID();const created=iso(new Date());
    await client.query("INSERT INTO offers(id,workspace_id,mentor_id,title,category,level,duration_minutes,credit_cost,description,created_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)", [id,workspaceId,activeMemberId,data.title,data.category,data.level,data.durationMinutes,data.creditCost,data.description,created]);
    for(const start of parsed){const sid=randomUUID();await client.query("INSERT INTO slots(id,workspace_id,offer_id,starts_at,ends_at,created_at) VALUES($1,$2,$3,$4,$5,$6)", [sid,workspaceId,id,iso(start),iso(start.getTime()+data.durationMinutes*60000),created]);}
    return {offerId:id};
  });
}
async function balanceFor(workspaceId:string,memberId:string):Promise<number>{
  const row_=await row(pool,`SELECT COALESCE(SUM(e.delta_credits),0) AS balance FROM ledger_entries e JOIN credit_accounts a ON a.id=e.account_id WHERE a.workspace_id=$1 AND a.member_id=$2`, [workspaceId,memberId]) as {balance:number}|undefined;
  return Number(row_?.balance??0);
}
function ensureIdempotencyKey(key:string){if(!key||key.length<12||key.length>100)throw new DomainError("INVALID_IDEMPOTENCY_KEY","Refresh the page and retry this action.",422);}
export async function bookSlot(workspaceId:string,activeMemberId:string,offerId:string,slotId:string,key:string){
  ensureIdempotencyKey(key);
  return await transaction(async (client)=>{
    const previous=await previousMutation(client,workspaceId,key,"BOOKING");if(previous)return previous;
    const offer=await row(client,"SELECT * FROM offers WHERE workspace_id=$1 AND id=$2", [workspaceId,offerId]) as OfferRow|undefined;if(!offer)throw new DomainError("OFFER_NOT_FOUND","This skill offer could not be found.",404);
    const slot=await row(client,"SELECT * FROM slots WHERE workspace_id=$1 AND offer_id=$2 AND id=$3", [workspaceId,offerId,slotId]) as SlotRow|undefined;if(!slot)throw new DomainError("SLOT_NOT_FOUND","That time slot could not be found.",404);
    if(offer.mentor_id===activeMemberId)throw new DomainError("OWN_OFFER","You cannot book your own offer.",409);
    if(new Date(slot.starts_at).getTime()<=Date.now())throw new DomainError("SLOT_IN_PAST","This time slot has already passed.",409);
    const taken=await row(client,"SELECT id FROM bookings WHERE workspace_id=$1 AND slot_id=$2 AND status='BOOKED'", [workspaceId,slotId]);if(taken)throw new DomainError("SLOT_UNAVAILABLE","This slot has just been booked. Choose another time.",409);
    const balance=await balanceFor(workspaceId,activeMemberId);if(balance<offer.credit_cost)throw new DomainError("INSUFFICIENT_CREDITS",`You need ${offer.credit_cost} credits, but have only ${balance} available.`,409,{required:offer.credit_cost,available:balance});
    const active=await row(client,"SELECT COUNT(*) AS count FROM bookings WHERE workspace_id=$1 AND learner_id=$2 AND status='BOOKED'", [workspaceId,activeMemberId]) as {count:number};if(Number(active.count)>=3)throw new DomainError("BOOKING_LIMIT_REACHED","You already have three active bookings. Complete or cancel one before booking another.",409);
    const overlap=await row(client,"SELECT booking_code FROM bookings WHERE workspace_id=$1 AND learner_id=$2 AND status='BOOKED' AND starts_at<$3 AND ends_at>$4 LIMIT 1", [workspaceId,activeMemberId,slot.ends_at,slot.starts_at]) as {booking_code:string}|undefined;if(overlap)throw new DomainError("TIME_OVERLAP",`This time overlaps your existing session ${overlap.booking_code}.`,409);
    const id=randomUUID();const code=`SS-${new Date().toISOString().slice(2,10).replaceAll("-","")}-${randomBytes(2).toString("hex").toUpperCase()}`;const now=iso(new Date());
    await client.query("INSERT INTO bookings(id,booking_code,workspace_id,offer_id,slot_id,learner_id,mentor_id,starts_at,ends_at,credits,status,booked_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)", [id,code,workspaceId,offerId,slotId,activeMemberId,offer.mentor_id,slot.starts_at,slot.ends_at,offer.credit_cost,"BOOKED",now]);
    await recordLedger(client,workspaceId,"BOOKING",`Booked ${offer.title}`,id,[{accountKey:`member:${activeMemberId}`,delta:-offer.credit_cost},{accountKey:"system:escrow",delta:offer.credit_cost}],key);
    const result={bookingId:id,bookingCode:code,creditsDeducted:offer.credit_cost,newBalance:await balanceFor(workspaceId,activeMemberId),status:"BOOKED"};await client.query(saveMutationSql(workspaceId,key,"BOOKING",result), [randomUUID(),workspaceId,key,"BOOKING",JSON.stringify(result),iso(new Date())]);return result;
  });
}
export async function cancelBooking(workspaceId:string,activeMemberId:string,bookingId:string,key:string){
  ensureIdempotencyKey(key);return await transaction(async (client)=>{
    const previous=await previousMutation(client,workspaceId,key,"CANCEL");if(previous)return previous;
    const b=await row(client,"SELECT * FROM bookings WHERE workspace_id=$1 AND id=$2", [workspaceId,bookingId]) as any;if(!b)throw new DomainError("BOOKING_NOT_FOUND","This session could not be found.",404);
    if(b.learner_id!==activeMemberId)throw new DomainError("NOT_BOOKING_LEARNER","Only the learner who made this booking can cancel it.",403);
    if(b.status!=="BOOKED")throw new DomainError("BOOKING_NOT_CANCELLABLE","Only a booked session can be cancelled.",409);
    const refund=calculateRefund(Number(b.credits),new Date(b.starts_at),new Date());const retained=Number(b.credits)-refund;const now=iso(new Date());
    await client.query("UPDATE bookings SET status='CANCELLED',refund_credits=$1,cancelled_at=$2 WHERE id=$3 AND workspace_id=$4 AND status='BOOKED'", [refund,now,bookingId,workspaceId]);
    await recordLedger(client,workspaceId,"REFUND",`Cancellation refund for ${b.booking_code}`,bookingId,[{accountKey:"system:escrow",delta:-Number(b.credits)},{accountKey:`member:${activeMemberId}`,delta:refund},{accountKey:"system:reserve",delta:retained}],key);
    const result={status:"CANCELLED",refundCredits:refund,retainedCredits:retained,newBalance:await balanceFor(workspaceId,activeMemberId),slotReleased:true};await client.query(saveMutationSql(workspaceId,key,"CANCEL",result), [randomUUID(),workspaceId,key,"CANCEL",JSON.stringify(result),iso(new Date())]);return result;
  });
}
export async function completeBooking(workspaceId:string,activeMemberId:string,bookingId:string,key:string){
  ensureIdempotencyKey(key);return await transaction(async (client)=>{
    const previous=await previousMutation(client,workspaceId,key,"COMPLETE");if(previous)return previous;
    const b=await row(client,"SELECT * FROM bookings WHERE workspace_id=$1 AND id=$2", [workspaceId,bookingId]) as any;if(!b)throw new DomainError("BOOKING_NOT_FOUND","This session could not be found.",404);
    if(b.mentor_id!==activeMemberId)throw new DomainError("NOT_BOOKING_MENTOR","Only the mentor who owns this offer can complete the session.",403);
    if(b.status!=="BOOKED")throw new DomainError("BOOKING_NOT_COMPLETABLE","This session is no longer eligible for completion.",409);
    if(Date.now()<new Date(b.starts_at).getTime())throw new DomainError("SESSION_NOT_STARTED","This session cannot be completed before its scheduled start time.",409);
    const now=iso(new Date());await client.query("UPDATE bookings SET status='COMPLETED',completed_at=$1 WHERE id=$2 AND workspace_id=$3 AND status='BOOKED'", [now,bookingId,workspaceId]);
    await recordLedger(client,workspaceId,"EARNING",`Completed session ${b.booking_code}`,bookingId,[{accountKey:"system:escrow",delta:-Number(b.credits)},{accountKey:`member:${activeMemberId}`,delta:Number(b.credits)}],key);
    const result={status:"COMPLETED",mentorCreditsEarned:Number(b.credits),newBalance:await balanceFor(workspaceId,activeMemberId)};await client.query(saveMutationSql(workspaceId,key,"COMPLETE",result), [randomUUID(),workspaceId,key,"COMPLETE",JSON.stringify(result),iso(new Date())]);return result;
  });
}
export async function rateBooking(workspaceId:string,activeMemberId:string,bookingId:string,score:number){
  return await transaction(async (client)=>{
    const b=await row(client,"SELECT * FROM bookings WHERE workspace_id=$1 AND id=$2", [workspaceId,bookingId]) as any;if(!b)throw new DomainError("BOOKING_NOT_FOUND","This session could not be found.",404);
    if(b.learner_id!==activeMemberId)throw new DomainError("NOT_BOOKING_LEARNER","Only the learner can rate this session.",403);
    if(b.status!=="COMPLETED")throw new DomainError("SESSION_NOT_COMPLETED","You can rate a session only after it is completed.",409);
    if(await row(client,"SELECT id FROM ratings WHERE booking_id=$1", [bookingId]))throw new DomainError("RATING_ALREADY_EXISTS","You have already rated this completed session.",409);
    await client.query("INSERT INTO ratings(id,workspace_id,booking_id,offer_id,learner_id,score,created_at) VALUES($1,$2,$3,$4,$5,$6,$7)", [randomUUID(),workspaceId,bookingId,b.offer_id,activeMemberId,score,iso(new Date())]);
    const aggregate=await row(pool,"SELECT AVG(score) AS average,COUNT(*) AS count FROM ratings WHERE offer_id=$1", [b.offer_id]) as {average:number;count:number};return {success:true,ratingAverage:Number(aggregate.average),ratingCount:Number(aggregate.count)};
  });
}
export async function listBookings(workspaceId:string,activeMemberId:string,view:"learner"|"mentor"){
  const column=view==="mentor"?"mentor_id":"learner_id";
  return await query(pool,`SELECT b.*,o.title AS offer_title,o.category,o.duration_minutes,l.display_name AS learner_name,m.display_name AS mentor_name,
    r.score AS rating_score,CASE WHEN r.id IS NULL THEN 0 ELSE 1 END AS has_rating
    FROM bookings b JOIN offers o ON o.id=b.offer_id JOIN members l ON l.id=b.learner_id JOIN members m ON m.id=b.mentor_id
    LEFT JOIN ratings r ON r.booking_id=b.id WHERE b.workspace_id=$1 AND b.${column}=$2 ORDER BY b.starts_at ASC`, [workspaceId,activeMemberId]) as any[];
}
export async function getBooking(workspaceId:string,activeMemberId:string,bookingId:string){
  const row_=await row(pool,`SELECT b.*,o.title AS offer_title,o.category,o.duration_minutes,l.display_name AS learner_name,m.display_name AS mentor_name
    FROM bookings b JOIN offers o ON o.id=b.offer_id JOIN members l ON l.id=b.learner_id JOIN members m ON m.id=b.mentor_id
    WHERE b.workspace_id=$1 AND b.id=$2 AND (b.learner_id=$3 OR b.mentor_id=$4)`, [workspaceId,bookingId,activeMemberId,activeMemberId]);
  if(!row_)throw new DomainError("BOOKING_NOT_FOUND","This booking could not be found for the active member.",404);
  return row_;
}
export async function getWallet(workspaceId:string,activeMemberId:string){
  const account=await accountId(pool as unknown as PoolClient,workspaceId,`member:${activeMemberId}`);
  const rows=await query(pool,`SELECT e.id,e.delta_credits,t.transaction_type,t.description,t.created_at,t.booking_id,b.booking_code
    FROM ledger_entries e JOIN ledger_transactions t ON t.id=e.transaction_id LEFT JOIN bookings b ON b.id=t.booking_id
    WHERE e.workspace_id=$1 AND e.account_id=$2 ORDER BY e.created_at DESC,e.id DESC`, [workspaceId,account]) as any[];
  const balance=rows.reduce((sum,row_)=>sum+Number(row_.delta_credits),0);
  const txCheck=await query(pool,`SELECT t.id,COALESCE(SUM(e.delta_credits),0) AS total FROM ledger_transactions t JOIN ledger_entries e ON e.transaction_id=t.id WHERE t.workspace_id=$1 GROUP BY t.id HAVING COALESCE(SUM(e.delta_credits),0)<>0`, [workspaceId]) as any[];
  return {balance,transactions:rows.map(r=>({id:r.id,type:r.transaction_type,description:r.description,amount:Number(r.delta_credits),created_at:r.created_at,booking_id:r.booking_id,booking_code:r.booking_code})),reconciled:txCheck.length===0};
}
export async function getLedger(workspaceId:string,activeMemberId:string){return await getWallet(workspaceId,activeMemberId);}
export function calculateRefund(credits:number,startsAt:Date,now=new Date()):number{return startsAt.getTime()-now.getTime()>=2*60*60*1000?credits:Math.floor(credits/2);}
export { pool };
await initDatabase().catch((e) => console.error("initDatabase", e));
