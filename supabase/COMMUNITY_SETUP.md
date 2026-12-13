# Stories and ideas for Gorod Chudes

This update adds:
- Mobile-friendly Stories rail and full-screen story viewer on the home page.
- Public idea submission form.
- Admin tab to publish/delete Stories and moderate incoming ideas.
- Glass-style responsive layouts matching the existing warm yellow palette.

## Supabase setup (required for ideas)
1. Open the project's Supabase SQL Editor.
2. Run `supabase/ideas-and-stories.sql`.
3. Confirm the existing Storage bucket `site-images` is public and accepts uploads from signed-in administrators. Existing site photo uploads already use this bucket.
4. The Stories themselves are saved in the existing `site_content.data` JSON record, so no additional Stories table is required.

The site uses the existing Supabase `admin_users` table and the current authenticated admin session. Public idea submissions are private until an administrator reviews them.
