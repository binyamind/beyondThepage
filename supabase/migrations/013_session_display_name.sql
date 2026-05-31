-- Add display name to sessions for story attribution
alter table anonymous_sessions add column display_name text;

-- Add creator display name directly to generations for denormalized access
alter table generations add column creator_name text;
