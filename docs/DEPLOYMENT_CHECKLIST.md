# Local Run and Verification Checklist

This build is configured for localhost, not public cloud deployment.

- [ ] Node.js 22.16+ installed.
- [ ] `npm install` completes.
- [ ] `npm run dev` starts without application errors.
- [ ] Open `http://localhost:3000`.
- [ ] Landing page shows Roll No. / Enrollment ID: 2601040014 without scrolling.
- [ ] No sign-in screen appears.
- [ ] Six fictional members are available in the switcher.
- [ ] Marketplace shows at least 12 offers.
- [ ] Search, category and level filters, and sorting work.
- [ ] Fully Booked offers cannot be booked.
- [ ] Priya can book a 3-credit available session from 10 credits and reaches 7.
- [ ] A learner with insufficient credits is blocked.
- [ ] A fourth active booking is blocked.
- [ ] An overlapping slot is blocked.
- [ ] Own-offer booking is blocked.
- [ ] Full refund works at least two hours before start.
- [ ] 50% rounded-down refund works less than two hours before start.
- [ ] Cancelled slot becomes available again.
- [ ] Mentor completion is blocked before start and allowed at/after start.
- [ ] Mentor receives credits exactly once.
- [ ] A completed session can be rated once only.
- [ ] Refresh preserves database state.
- [ ] Reset Demo restores sample fixtures.
