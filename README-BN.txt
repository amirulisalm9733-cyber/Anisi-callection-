ANISI CALLECTION — FINAL WEBSITE PACKAGE
========================================

এই প্যাকেজে আছে:
- Responsive storefront (mobile + desktop)
- English default + Bengali language toggle
- Emerald, Midnight, Royal, Sand, Minimal — ৫টি theme
- Books, Clothing, Foods category এবং nested subcategory schema
- Product listing, search, sorting, featured products, cart, wishlist
- Product details, unit, variants data support
- WhatsApp checkout + Supabase order record
- Admin authentication with Supabase Auth
- Admin dashboard, product/category/order/offer/settings management
- Store settings, delivery PIN list, COD setting fields
- Book manuscript editor (Markdown export)
- Database schema and RLS/storage setup
- Round SVG brand logo

SETUP — একদম ধাপে ধাপে
----------------------
1. ZIP Extract করো।
2. Supabase Dashboard → SQL Editor → New query।
3. supabase/schema.sql-এর সম্পূর্ণ SQL paste করে Run করো।
4. Supabase → Authentication → Users থেকে Admin user তৈরি করো।
5. তৈরি হওয়া user-এর UUID কপি করো।
6. SQL Editor-এ চালাও:
   insert into public.admins(user_id,display_name)
   values ('YOUR-UUID-HERE','Anisur Rahmani');
7. js/config.js-এ Supabase Project URL এবং Publishable key বসানো আছে।
   Browser-এ শুধু Publishable/anon key ব্যবহার করবে।
   service_role / Secret key কখনো frontend-এ বসাবে না।
8. index.html-সহ পুরো folder Vercel-এ deploy করো (GitHub import অথবা CLI)।
9. Deploy URL Supabase Authentication → URL Configuration → Site URL / Redirect URLs-এ যোগ করো।

ADMIN
-----
Website-এর Admin button → Supabase Auth email/password দিয়ে sign in।
তারপর Admin UUID public.admins টেবিলে থাকা আবশ্যক।

PRODUCT IMAGE
------------
Product management-এ এখন Image URL field আছে। Product images bucket public।
পরবর্তী উন্নতিতে Admin upload widget যুক্ত করে সরাসরি bucket-এ upload করো।

BOOK PDF SECURITY
-----------------
book-files bucket private রাখা হয়েছে। PDF download public URL দিয়ে দেবে না।
Production-এ Admin-only upload এবং server-validated signed URL flow ব্যবহার করো।
বর্তমান UI-তে secure customer PDF entitlement/download workflow এখনো সম্পূর্ণ নয়।
PDF permission যাচাই না করে book file public করো না।

IMPORTANT PRODUCTION NOTES
--------------------------
- WhatsApp message পাঠানো মানেই অর্ডার seller কর্তৃক confirmed নয়।
- Payment gateway এখন নেই; WhatsApp order only, COD configuration schema-তে আছে।
- Storefront-এর basic shopping flow কাজ করে; advanced features যেমন full variant matrix,
  product multi-image upload UI, PDF entitlement, automatic PDF book export, delivery
  PIN validation, invoice/tracking, review moderation UI, banner image uploader,
  analytics এবং customer notification-এর জন্য অতিরিক্ত implementation লাগবে।
- RLS policies schema-তে দেওয়া হয়েছে। Production launch-এর আগে নিজের ডেটা ও
  business workflow অনুযায়ী security audit করো।
- Supabase Publishable key browser-এ থাকা স্বাভাবিক; Secret key নয়।
- WhatsApp নম্বর বর্তমানে 919883196018।
