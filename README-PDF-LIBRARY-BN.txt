PDF Books Library চালু করার ধাপ
===============================
১. Supabase Dashboard → SQL Editor খুলুন।
২. pdf-library-migration.sql ফাইলের SQL চালান।
৩. Supabase Storage-এ book-files bucket আছে কি না দেখুন। schema.sql দিয়ে নতুন সেটআপ হলে bucket তৈরি হবে।
৪. Admin → Book Creator-এ যান। Title, Author এবং Category নিজের হাতে লিখুন। PDF Upload করুন।
৫. Publish to PDF Books Library টিক দিয়ে Save Draft বোতাম চাপুন (বোতামটি এখন Save Draft হলেও টিক দিলে Published হবে)।
৬. হোমপেজে PDF Books Library নামে আলাদা অংশে বইটি দেখা যাবে। Read PDF দিয়ে দেখা যাবে; Allow PDF download টিক থাকলে Download বাটনও থাকবে।
৭. Product-এর Books category আগের মতোই সাধারণ বিক্রির পণ্য দেখাবে; Book Creator-এর PDF সেখানে যোগ হবে না।

গুরুত্বপূর্ণ:
- GitHub Pages-এ নতুন ZIP-এর ফাইল আপলোড/commit করে deploy করতে হবে। শুধু ZIP বানালে live site বদলাবে না।
- SQL migration চালানো ছাড়া পুরনো Supabase database-এ category/pdf_storage_path/download_enabled কলাম বা policy থাকবে না।
- Download toggle UI-তে বাটন লুকায়; PDF viewer-এ দেখা যায় এমন ফাইল সম্পূর্ণ কপি/স্ক্রিনশট/প্রিন্ট আটকানোর DRM নয়।
- লাইভ Supabase credentials ছাড়া এখানে end-to-end পরীক্ষা করা সম্ভব হয়নি।
