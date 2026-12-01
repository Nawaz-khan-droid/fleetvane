-- V18: Activate existing self-registered CLIENT accounts left in pending_activation
--      while preserving PENDING_ACTIVATION for manager-invited drivers.

UPDATE users
SET status = 'ACTIVE'
WHERE UPPER(role) = 'CLIENT'
  AND LOWER(COALESCE(status, 'pending_activation')) = 'pending_activation';
