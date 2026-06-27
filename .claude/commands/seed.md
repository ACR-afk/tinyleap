Run the TinyLeap seed script to wipe and repopulate the database with realistic test data.

Run: `node seed.js` in `C:\Users\chait\tinyleap\server`

This will:
- Delete all existing data (users, children, attendance, notes, meals, messages, photos, etc.)
- Create 1 teacher (teacher@tinyleap.com / teacher123)
- Create 6 parents and 7 children with realistic profiles, allergies, and sibling relationships
- Populate 14 days of attendance, notes, milestones, calendar events, and message threads

After the seed completes, confirm success and remind the user of the test credentials.
