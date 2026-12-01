# Wanderlust Frontend UI and Change Guide

This document summarizes the current frontend implementation and the changes that are needed or recommended. It covers the public website, listing forms, authentication pages, host AI check, admin dashboard, shared components and responsive behavior.

## 1. Navigation Bar

### Current UI

- A circular compass logo appears in red.
- The `Explore` link opens the listings page.
- The search area contains:
  - A `Search destinations` text field.
  - A hidden reference-image upload icon.
  - A red rounded `Search` button.
- `Airbnb your home` links to the new-listing page.
- Guests see `Sign up` and `Login`.
- Logged-in users see `Log out`.
- Administrators also see `AI Trust & Results`.
- The navbar becomes a Bootstrap collapse menu on smaller screens.

### Recommended changes

- Add `Wanderlust` text beside the compass logo.
- Separate the destination search and image upload controls more clearly.
- Replace `Airbnb your home` with `Host a property`.
- Add consistent spacing and stronger mobile menu behavior.
- Use a single account dropdown for profile actions instead of separate links if a profile menu is added later.
- Keep login and signup pages free of unnecessary public search controls.
- Add active-link styling for the current page.
- Improve keyboard focus styles for every navbar control.

Relevant file:

- [views/includes/navbar.ejs](views/includes/navbar.ejs)

---

## 2. Explore and Listings Page

### Current UI

- Category filters are displayed horizontally:
  - Trending
  - Rooms
  - Iconic Cities
  - Mountains
  - Arctic
  - Castles
  - Camping
  - Farms
  - Domes
  - Boats
- Category icons and labels are centered.
- The selected category has a dark underline.
- A GST switch is displayed beside the filters.
- Listings appear in Bootstrap rows:
  - Three cards on large screens.
  - Two cards on medium screens.
  - One card on small screens.
- Each card contains:
  - Cover photo.
  - Listing title.
  - Price per night.
  - Optional GST information.
  - Optional truncated description.
- AI ranking, ranks and similarity scores are not displayed on normal property cards.
- AI fallback search shows a Bootstrap warning when Cloudflare is unavailable.
- A message appears when an AI or normal search has no results.

### Recommended changes

- Use horizontal scrolling category filters instead of hiding categories on mobile.
- Add a light background or pill to the selected category as well as the underline.
- Keep exactly one clear active category.
- Reduce the listing image height to approximately 240–280 px on most screens.
- Add the location or country clearly below or beside the title.
- Truncate descriptions to two or three lines.
- Improve the price layout:
  - Bold title.
  - Location on one line.
  - Price on the next line.
  - Optional rating or category badge.
- Keep all internal AI rank, RRF and similarity details hidden.
- Make the no-results and fallback alerts smaller and less disruptive.
- Improve spacing for mobile cards.
- Add image loading placeholders or a fallback image if a listing photo fails.
- Preserve normal keyword search and category filtering behavior.

Relevant files:

- [views/listings/index.ejs](views/listings/index.ejs)
- [public/css/style.css](public/css/style.css)

---

## 3. Listing Details Page

### Current UI

- Listing title is displayed above the content card.
- The cover photo and additional gallery photos are visible.
- The host username appears as:
  - `Owned By<username>`
- Listing description, price, location and country are displayed.
- Listing owners see:
  - `Edit`
  - `Delete`
- Logged-in users see a review form.
- Reviews use starability star controls.
- Existing reviews show:
  - Author username.
  - Rating.
  - Comment.
  - Delete button.
- A Mapbox map is displayed at the bottom.

### Recommended changes

- Build a larger property-gallery layout with one main photo and supporting photos.
- Add clear sections:
  - About this place.
  - Amenities.
  - Location.
  - Reviews.
  - Host information.
- Replace `Owned By<username>` with `Hosted by <username>`.
- Format the price as a booking summary card:
  - Nightly price.
  - GST information.
  - Estimated total.
- Move owner actions into an owner menu or a right-aligned action area.
- Show the delete-review control only to the review author or an authorized admin.
- Improve star-rating spacing and labels.
- Add a mobile-friendly booking or reservation card.
- Make the Mapbox container responsive rather than using a fixed viewport height/width.
- Add a useful state if the map location cannot be loaded.
- Add image loading states and fallback text for gallery images.
- Improve spacing and alignment in the listing heading and content card.

Relevant file:

- [views/listings/show.ejs](views/listings/show.ejs)

---

## 4. Create Listing Form

### Current UI

- Heading: `Create a new listing`.
- Fields:
  - Title.
  - Description.
  - Cover photo.
  - Additional photos.
  - Price.
  - Country.
  - Category.
  - Location.
- Optional `Check listing with AI (optional)` button.
- Primary `ADD` button.
- Existing help text mentions AI in-memory copies and image size limits.
- Bootstrap client-side validation is enabled.

### Recommended changes

- Split the form into clear sections:
  - Property information.
  - Photos.
  - Location and price.
- Replace the basic upload controls with photo preview cards.
- Show a `Cover photo` badge on the main image.
- Add remove and replace controls for selected photos.
- Mark Category and Location as required fields.
- Use clearer labels:
  - `Property title`.
  - `Property description`.
  - `Nightly price`.
  - `Property category`.
- Replace technical upload help text with ordinary instructions.
- Change `Check listing with AI (optional)` to:
  - `Check photos and details`.
- Keep the AI check secondary and optional.
- Rename `ADD` to `Publish listing`.
- Use the red Wanderlust brand colour for the primary publishing button.
- Keep the form centered and limit overly wide fields.
- Add a short summary of the listing before the final publish action.

Relevant file:

- [views/listings/new.ejs](views/listings/new.ejs)

---

## 5. Edit Listing Form

### Current UI

- Heading: `Edit your listing`.
- Fields retain existing title and description values.
- The current cover photo is shown.
- A replacement cover-photo upload is available.
- Existing gallery photos are shown.
- New gallery photos can be uploaded.
- Price, country, category and location fields are available.
- Optional AI check is shown.
- The primary action is currently labeled `Edit`.

### Recommended changes

- Clearly separate existing photos from newly selected photos.
- Add a visible `Replace cover photo` label.
- Add immediate previews for replacement photos.
- Rename `Edit` to `Save changes`.
- Preserve entered values after an AI check.
- Use ordinary upload instructions instead of technical descriptions.
- Add a confirmation state after changes are saved.
- Add a cancel or back button.
- Keep the AI check secondary and clearly optional.
- Avoid moving or deleting existing gallery photos accidentally.
- Label a cover replacement clearly if only the cover is being changed.

Relevant file:

- [views/listings/edit.ejs](views/listings/edit.ejs)

---

## 6. Host AI Listing Check

### Current UI

- The AI check is optional on create and edit forms.
- It compares against existing listing records.
- It checks duplicate photos, visually similar photos, duplicate details, price anomalies, missing information and image/text consistency.
- Results are currently presented in a user-friendly partial with Bootstrap alerts.

### Current alert styles

- Red `alert-danger`:
  - Heading: `Listing needs attention`.
- Green `alert-success`:
  - Heading: `Listing check passed`.
- Warning `alert-warning`:
  - Used when AI is unavailable.

### Content shown to hosts

- Short ordinary-language warning messages.
- Potential matching listing photo.
- Matching listing title.
- Matching listing location.
- Replacement-photo or details-review suggestion.

### Technical details that should remain hidden

- AI rank numbers.
- RRF scores.
- Cosine similarity values.
- Perceptual-hash distances.
- Embedding dimensions.
- Internal in-memory processing explanations.
- Long technical processing paragraphs.

### Recommended further improvements

- Add a warning icon beside red alerts.
- Add a check icon beside green alerts.
- Add a `Rerun check` button after the host edits details or replaces a photo.
- Show duplicate-photo matches as a compact card with:
  - Photo.
  - Listing title.
  - Location.
- Use one short alert when several similar warnings are detected.
- Mention that the check is advisory and not guaranteed.
- Do not automatically reject or prevent publishing.
- Keep the form values visible after rerunning a check.
- Avoid technical file-clearing or browser behavior explanations.

Relevant file:

- [views/listings/_hostAiCheck.ejs](views/listings/_hostAiCheck.ejs)

---

## 7. Login and Signup Pages

### Current UI

- Login heading: `Login`.
- Login fields:
  - Username.
  - Password.
- Login uses a green button.
- Signup heading: `SignUp on Wanderlust`.
- Signup fields:
  - Username.
  - Email.
  - Password.
- Signup uses a green button.
- Bootstrap validation feedback is enabled.

### Recommended changes

- Use the Wanderlust red brand colour for primary buttons.
- Place login and signup forms in a centered card.
- Add a branded side panel or travel image on larger screens.
- Add clearer placeholder text.
- Add show/hide password controls.
- Add password guidance on signup.
- Add a direct link from login to signup and vice versa.
- Add `Forgot password?` only if a secure website reset flow is implemented.
- Use full-width buttons on mobile.
- Improve heading and form spacing.
- Keep validation messages close to each field.

Relevant files:

- [views/users/login.ejs](views/users/login.ejs)
- [views/users/signup.ejs](views/users/signup.ejs)

---

## 8. Admin AI Trust and Results Page

### Current UI

- `AI Trust & Results` appears only for administrators.
- `Scan all existing listings` starts the scan.
- The latest scan date is displayed.
- Summary cards show:
  - Listings scanned.
  - Listings with duplicate-photo signals.
  - Similar listing pairs.
  - Potentially duplicate listing records.
  - Price anomalies.
  - Content inconsistencies.
  - Missing-information signals.
  - Listings needing human review.
- Each flagged listing shows:
  - Listing title and location.
  - Review priority.
  - Status.
  - A review score.
  - Listing photos.
  - Signal explanations.
  - Related listing comparisons.
- Admin controls include:
  - Admin note.
  - Clarification request.
  - Record request.
  - Mark legitimate.
  - Escalate.

### Recommended changes

- Replace very large display numbers with softer summary cards and icons.
- Rename `Risk score` to `Review score` or `Review priority`.
- Make it clear that the review score is a heuristic, not a fraud probability.
- Turn related listings into compact side-by-side comparison cards.
- Remove technical similarity values from the admin UI unless there is a detailed review mode.
- Add filters:
  - Pending.
  - Escalated.
  - Legitimate.
- Add listing search and priority sorting.
- Add confirmation before escalating or marking legitimate.
- Add a loading state to the scan button.
- Distinguish human action clearly as `Admin decision`.
- Add date and administrator information for completed decisions.
- Keep no automatic listing edits, rejection or account suspension.

Relevant file:

- [views/ai/review.ejs](views/ai/review.ejs)

---

## 9. Flash Messages

### Current UI

- Success messages use green Bootstrap alerts.
- Error messages use red Bootstrap alerts.
- Alerts include a close button.
- Alerts are centered using fixed column offsets.

### Recommended changes

- Use a responsive container-width alert.
- Keep alerts close to the top of the content.
- Add consistent icons:
  - Green check for success.
  - Red exclamation for errors.
- Avoid fixed `col-6` positioning.
- Give important alerts enough width on mobile.
- Keep dismiss behavior and accessibility labels.
- Use the same short wording style as host AI alerts.

Relevant file:

- [views/includes/flash.ejs](views/includes/flash.ejs)

---

## 10. Footer

### Current UI

- A grey footer bar.
- Social icons:
  - Facebook.
  - Instagram.
  - LinkedIn.
- Copyright:
  - `WanderLust Private Limited`.
- Text links:
  - Privacy.
  - Terms.

### Recommended changes

- Replace or hide social icons until real URLs are available.
- Create working Privacy and Terms routes or remove the broken links.
- Add an About or Contact link if those pages exist.
- Keep the footer compact on mobile.
- Add accessible names to all footer links and social icons.
- Keep the copyright text clearly centered.
- Avoid large blank vertical space.

Relevant file:

- [views/includes/footer.ejs](views/includes/footer.ejs)

---

## 11. Global Styling

### Current design

- Font: Plus Jakarta Sans.
- Primary red: `#fe424d`.
- Body text: dark charcoal.
- Listing cards have no heavy border.
- Listing images use rounded corners and cover cropping.
- Search and filter controls use a rounded Airbnb-style design.
- The footer uses a light grey background.
- The page uses Bootstrap 5.3.8 plus custom CSS.
- Font Awesome supplies icons.
- Mapbox supplies the listing map.

### Recommended design direction

- Keep the existing red, white and charcoal palette.
- Use consistent button radius:
  - Pill-shaped search controls.
  - Slightly rounded form buttons.
- Use consistent card spacing and border radii.
- Avoid heavy gradients and strong shadows.
- Avoid technical AI result panels in public pages.
- Use accessible contrast:
  - Red text/buttons should maintain readable contrast.
  - Do not rely only on colour to communicate status.
- Use icons with labels for important actions.
- Keep Plus Jakarta Sans consistent across headings and body text.
- Use Bootstrap alerts and card components instead of custom technical panels.

Relevant file:

- [public/css/style.css](public/css/style.css)

---

## 12. Mobile UI Improvements

### Required changes

- Keep the navbar collapsed menu usable without overflowing.
- Make the destination search full-width on small screens.
- Replace hidden category filters with horizontal scrolling.
- Use one listing card column below approximately 768 px.
- Stack create/edit form fields.
- Make AI check and publish buttons full-width on mobile.
- Keep listing detail owner actions accessible.
- Prevent Mapbox from exceeding the viewport width.
- Reduce large vertical spacing on phones.
- Keep footer actions above the viewport edge.
- Use minimum touch targets of approximately 44 px.
- Ensure photo previews and gallery controls remain usable on small screens.
- Test login, signup, listing, edit and admin layouts at:
  - 320 px.
  - 375 px.
  - 768 px.
  - 1024 px.
  - 1440 px.

---

## 13. Final UI Priority Order

### Highest priority

1. Improve listing-card mobile layout.
2. Simplify the create-listing form.
3. Simplify and beautify the host AI check alerts.
4. Improve navbar and account actions.
5. Improve listing-details information hierarchy.
6. Improve login and signup layouts.

### Medium priority

1. Improve category-filter scrolling.
2. Improve review layout and review-author controls.
3. Improve admin scan summary cards.
4. Improve flash alert positioning.
5. Improve footer routes and links.

### Lower priority

1. Add profile and account menus.
2. Add booking/reservation controls.
3. Add amenities and host sections.
4. Add advanced admin filtering.
5. Add a stronger custom-branded authentication side panel.
