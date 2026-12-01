-- V16: Track explicit demo flag on users and companies so demo simulation & seeding are strictly isolated from real accounts

ALTER TABLE users ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE companies
SET is_demo = TRUE
WHERE LOWER(name) IN ('demo transport logistics', 'acme corp');

UPDATE users
SET is_demo = TRUE
WHERE LOWER(email) IN (
    'admin@fleetvane.com',
    'manager@fleetvane.com',
    'client@fleetvane.com',
    'driver1@fleetvane.com',
    'driver2@fleetvane.com',
    'driver3@fleetvane.com'
);
