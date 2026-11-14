# تصميم نظام إدارة الفندق (Hotel Management System)

> تاسك تصميم فقط (System & Database Design) — بدون تنفيذ أو اتصال بقاعدة بيانات.

---

## 1. System Overview

فندق بوتيك فيه غرف متعددة وطاقم موظفين. الضيف بيحجز غرفة أو أكثر لفترة معينة، وكل حجز بيتابعه موظف واحد من البداية للنهاية.

**طريقة العمل:**
1. تسجيل الضيف بالنظام (الإيميل ورقم الهوية/الجواز ما بينكرروا).
2. الموظف بينشئ الحجز: بيحدد الضيف والغرف وتاريخ الدخول والخروج.
3. النظام بيتأكد إنو الغرف مش محجوزة بنفس الفترة، وبيحسب المبلغ الكلي.
4. الحجز بيمر بالحالات: `Pending` ← `Confirmed` ← `CheckedIn` ← `CheckedOut`، وممكن يصير `Cancelled`.

**تصنيف الحقول:**
- **Data**: بيانات أساسية بتوصف الكيان.
- **Relationship**: حقل بيربط collection بثانية.
- **Problem-Solving**: حقل مضاف أو محسوب لحل مشكلة بالنظام.

---

## 2. Database Design & Schemas

### 2.1 Guests

| Field | Type | Constraints | Classification |
|-------|------|-------------|----------------|
| fullName | String | required, trim | Data |
| email | String | required, **unique**, lowercase | Data |
| phone | String | required | Data |
| nationalId | String | required, **unique** | Data |

### 2.2 Rooms

| Field | Type | Constraints | Classification |
|-------|------|-------------|----------------|
| roomNumber | String | required, **unique** (مثل 101، 202) | Data |
| type | String (Enum) | required: `Single`, `Double`, `Suite`, `Deluxe` | Data |
| pricePerNight | Number | required, min 0 | Data |
| maxCapacity | Number | required, min 1 | Data |
| status | String (Enum) | `Available`, `Maintenance` — الافتراضي `Available` | Problem-Solving |

> `status` بيمنع حجز غرفة تحت الصيانة. ما حطيت `Occupied` لأن إشغال الغرفة بيتحدد من **تواريخ الحجوزات** وليس من حقل ثابت (الغرفة ممكن تكون فاضية اليوم ومحجوزة الشهر الجاي).

### 2.3 Employees

| Field | Type | Constraints | Classification |
|-------|------|-------------|----------------|
| fullName | String | required, trim | Data |
| role | String (Enum) | required: `Receptionist`, `Manager`, `Supervisor` | Data |
| phone | String | required | Data |

### 2.4 Bookings

| Field | Type | Constraints | Classification |
|-------|------|-------------|----------------|
| guestId | ObjectId (ref: Guest) | required | Relationship |
| employeeId | ObjectId (ref: Employee) | required | Relationship |
| rooms | Array of `{ room, pricePerNight }` | required، غرفة واحدة على الأقل | Relationship |
| rooms[].room | ObjectId (ref: Room) | required | Relationship |
| rooms[].pricePerNight | Number | required، سعر الغرفة **وقت الحجز** | Problem-Solving |
| bookingDate | Date | default: تاريخ اليوم | Data |
| checkInDate | Date | required | Data |
| checkOutDate | Date | required، لازم يكون بعد checkInDate | Data |
| status | String (Enum) | `Pending`, `Confirmed`, `CheckedIn`, `CheckedOut`, `Cancelled` — الافتراضي `Pending` | Data |
| totalAmount | Number | بينحسب بالسيرفر، min 0 | Problem-Solving |

**ليش `pricePerNight` موجود جوا الحجز؟** لأنه لو الفندق غيّر سعر الغرفة بعدين، الحجوزات القديمة لازم تضل بنفس السعر اللي انحجزت فيه.

> كل الـ collections فيها `timestamps: true` (createdAt / updatedAt تلقائياً).

---

## 3. Mongoose Schema Snippets (قواعد التحقق لكل Schema)

بدون كود: هاي قواعد التحقق اللي رح تنطبق على كل collection عند التنفيذ باستخدام Mongoose. كل الـ collections الأربعة فيها `timestamps` (تاريخ الإنشاء والتعديل تلقائياً).

### Guest Schema

| الحقل | النوع | قواعد التحقق |
|-------|-------|---------------|
| fullName | String | مطلوب، بيتشال منه الفراغات (trim) |
| email | String | مطلوب، **فريد** (unique)، بيتحول لأحرف صغيرة (lowercase) |
| phone | String | مطلوب |
| nationalId | String | مطلوب، **فريد** (unique) |

### Room Schema

| الحقل | النوع | قواعد التحقق |
|-------|-------|---------------|
| roomNumber | String | مطلوب، **فريد** (unique) |
| type | String | مطلوب، لازم يكون واحد من: Single, Double, Suite, Deluxe |
| pricePerNight | Number | مطلوب، 0 أو أكثر |
| maxCapacity | Number | مطلوب، 1 على الأقل |
| status | String | واحد من: Available, Maintenance — الافتراضي Available |

### Employee Schema

| الحقل | النوع | قواعد التحقق |
|-------|-------|---------------|
| fullName | String | مطلوب، trim |
| role | String | مطلوب، واحد من: Receptionist, Manager, Supervisor |
| phone | String | مطلوب |

### Booking Schema

| الحقل | النوع | قواعد التحقق |
|-------|-------|---------------|
| guestId | ObjectId | مطلوب، مرجع (ref) لـ Guest |
| employeeId | ObjectId | مطلوب، مرجع (ref) لـ Employee |
| rooms | Array | مطلوب، غرفة واحدة على الأقل، وكل عنصر فيه `room` (ObjectId، ref لـ Room، مطلوب) و`pricePerNight` (Number، مطلوب، 0 أو أكثر) |
| bookingDate | Date | الافتراضي تاريخ اليوم |
| checkInDate | Date | مطلوب |
| checkOutDate | Date | مطلوب، لازم يكون **بعد** checkInDate |
| status | String | واحد من: Pending, Confirmed, CheckedIn, CheckedOut, Cancelled — الافتراضي Pending |
| totalAmount | Number | بينحسب بالسيرفر (مو من المستخدم)، 0 أو أكثر |

**Index:** على `rooms.room` و`checkInDate` و`checkOutDate` بجدول الحجوزات، عشان البحث عن تداخل الحجوزات يكون أسرع.

---

## 4. Relationships & ERD

| العلاقة | النوع | الشرح |
|---------|-------|-------|
| Hotel → Rooms | 1 : N | الفندق فيه غرف كثيرة (فندق واحد، فمجموعة `Rooms` هي غرفه، وما في داعي collection للفندق). |
| Guest → Bookings | **1 : N** | الضيف ممكن يعمل حجوزات كثيرة، والحجز الواحد لضيف واحد بس. الـ ID بيتخزن عند الـ "N" يعني بالحجز (`guestId`). |
| Employee → Bookings | **1 : N** | الموظف بيدير حجوزات كثيرة، والحجز الواحد عليه موظف واحد. الـ ID بالحجز (`employeeId`). |
| Booking ↔ Room | **N : M** | الحجز فيه غرف كثيرة، والغرفة ممكن تكون بحجوزات كثيرة (بفترات غير متداخلة). |

**حل علاقة N:M:** علاقة N:M بتعطي كيان جديد. هنا الكيان الجديد هو العنصر `{ room, pricePerNight }` وبنخزنه كمصفوفة **جوا الحجز** (embedded). ما بنحط حجوزات جوا الغرفة لأن عددها بيكبر مع الوقت بدون حد. أما الغرف بالحجز الواحد فعددها قليل ومحدود.

**مخطط الـ ERD:**

![ERD Diagram](./ERD.png)

---

## 5. Business Rules

### 5.1 حساب عدد الليالي

```
nights = ceil( (checkOutDate − checkInDate) / (1000 × 60 × 60 × 24) )
```

- الطرح بيعطي النتيجة **بالميلي ثانية**، فبنقسمها على عدد الميلي ثانية باليوم (1000 ميلي → ثانية، × 60 → دقيقة، × 60 → ساعة، × 24 → يوم).
- شرط لازم يتحقق: `checkOutDate > checkInDate` (يعني الحد الأدنى ليلة وحدة).
- مثال: دخول 10/12 وخروج 13/12 ← **3 ليالي**.

### 5.2 حساب المبلغ الكلي

```
totalAmount = nights × (مجموع pricePerNight لكل الغرف بالحجز)
```

مثال: غرفتين (50 + 80) لمدة 3 ليالي ← `3 × (50 + 80) = 390`.

- بينحسب **بالسيرفر** والمستخدم ما بيرسله (عشان ما حد يتلاعب فيه).
- بيعتمد على `pricePerNight` المخزّن **داخل الحجز**، وليس على سعر الغرفة الحالي.

### 5.3 منع الحجز المزدوج (Double Booking)

فترتين **بيتداخلوا** إذا:

```
existing.checkInDate < new.checkOutDate   AND   existing.checkOutDate > new.checkInDate
```

**الخطوات قبل حفظ الحجز الجديد:**
1. نبحث بالحجوزات عن أي حجز فيه **نفس الغرفة** (لأي غرفة من الغرف المطلوبة) وفترته بتتداخل حسب الشرط فوق.
2. نحسب فقط الحجوزات الفعّالة: `Pending` و`Confirmed` و`CheckedIn`.
3. إذا لقينا حجز متداخل ← **نرفض الطلب** برسالة خطأ `409 Conflict`.
4. إذا ما لقينا ← الحجز بينحفظ طبيعي.

**ملاحظات:**
- الحجوزات `Cancelled` و`CheckedOut` ما بتمنع الحجز (الغرفة صارت فاضية).
- استخدمنا `<` و`>` وليس `<=` و`>=`، لأنه ضيف ممكن يطلع يوم 13 وضيف ثاني يدخل نفس اليوم 13 وهاد مسموح.
- ما بنحتاج حقل إضافي مثل `check=true`؛ الفحص بيتم من التواريخ الموجودة بالحجوزات كل مرة.

### 5.4 قواعد إضافية

- ما بينحجز غرفة حالتها `Maintenance`.
- الانتقال بين الحالات بالترتيب: `Pending → Confirmed → CheckedIn → CheckedOut`، والإلغاء (`Cancelled`) مسموح قبل `CheckedIn` فقط.
- أي `id` مو صحيح الصيغة ← خطأ `400`، وإذا مو موجود ← `404`. أخطاء السيرفر الغير متوقعة ← `500` من الـ error middleware.

---

## 6. Predicted REST APIs

### Guests

| Method | Endpoint | الوظيفة |
|--------|----------|---------|
| GET | `/api/guests` | عرض كل الضيوف |
| GET | `/api/guests/:id` | عرض ضيف معين |
| POST | `/api/guests` | إضافة ضيف |
| PUT | `/api/guests/:id` | تعديل بيانات ضيف |
| DELETE | `/api/guests/:id` | حذف ضيف |
| GET | `/api/guests/:id/bookings` | حجوزات ضيف معين |

### Rooms

| Method | Endpoint | الوظيفة |
|--------|----------|---------|
| GET | `/api/rooms` | عرض كل الغرف (فلترة بالنوع/الحالة) |
| GET | `/api/rooms/available?checkIn=&checkOut=` | الغرف المتاحة بفترة معينة |
| GET | `/api/rooms/:id` | عرض غرفة معينة |
| POST | `/api/rooms` | إضافة غرفة |
| PUT | `/api/rooms/:id` | تعديل غرفة |
| DELETE | `/api/rooms/:id` | حذف غرفة |

### Employees

| Method | Endpoint | الوظيفة |
|--------|----------|---------|
| GET | `/api/employees` | عرض كل الموظفين |
| GET | `/api/employees/:id` | عرض موظف معين |
| POST | `/api/employees` | إضافة موظف |
| PUT | `/api/employees/:id` | تعديل موظف |
| DELETE | `/api/employees/:id` | حذف موظف |
| GET | `/api/employees/:id/bookings` | الحجوزات اللي بيديرها الموظف |

### Bookings

| Method | Endpoint | الوظيفة |
|--------|----------|---------|
| GET | `/api/bookings` | عرض كل الحجوزات (فلترة بالحالة) |
| GET | `/api/bookings/:id` | عرض حجز مع بيانات الضيف والموظف والغرف (populate) |
| POST | `/api/bookings` | إنشاء حجز (مع فحص التداخل وحساب المبلغ) |
| PUT | `/api/bookings/:id` | تعديل تواريخ/غرف الحجز (مع إعادة الفحص والحساب) |
| PATCH | `/api/bookings/:id/status` | تغيير الحالة: confirm / check-in / check-out / cancel |
| DELETE | `/api/bookings/:id` | حذف حجز |

---

## 7. Planned Technology Stack

| المكتبة | سبب الاختيار |
|---------|--------------|
| **Node.js** | بيئة تشغيل الجافا سكريبت على السيرفر |
| **express** | بناء السيرفر والـ routing والـ middlewares |
| **mongoose** | وسيط بين السيرفر وMongoDB؛ بيوفر الـ Schema والـ validation والـ populate |
| **MongoDB** | قاعدة بيانات NoSQL مناسبة لتخزين الحجز مع مصفوفة الغرف |
| **dotenv** | قراءة المعلومات السرية (`PORT`, `MONGODB_URL`) من ملف `.env` |
| **morgan** | تسجيل كل طلب بالـ terminal لتسهيل اكتشاف الأخطاء |
| **nodemon** | إعادة تشغيل السيرفر تلقائياً عند تعديل الكود |
| **Postman** | اختبار الـ endpoints ومشاركة الـ collection |

---

## 8. Recommended Project Architecture (MVC)

```
hotel-management-system/
├── src/
│   ├── models/
│   │   ├── Guest.js
│   │   ├── Room.js
│   │   ├── Employee.js
│   │   └── Booking.js
│   ├── controllers/
│   │   ├── guests.controller.js
│   │   ├── rooms.controller.js
│   │   ├── employees.controller.js
│   │   └── bookings.controller.js
│   ├── routes/
│   │   ├── guests.routes.js
│   │   ├── rooms.routes.js
│   │   ├── employees.routes.js
│   │   └── bookings.routes.js
│   ├── middlewares/
│   │   ├── id.js              # التحقق من صحة الـ id
│   │   ├── notFound.js        # route غير موجود (404)
│   │   └── error.js           # معالجة الأخطاء بمكان واحد (500)
│   ├── utils/
│   │   ├── asyncHandler.js    # بدل تكرار try/catch
│   │   ├── connect.js         # الاتصال بقاعدة البيانات ثم تشغيل السيرفر
│   │   └── collection.js      # شكل موحد للـ response
│   └── app.js
├── .env
├── .env.example
├── .gitignore
├── package.json
└── DATABASE_DESIGN.md
```

**دور كل جزء:**
- `models`: تعريف الـ schemas.
- `routes`: ربط كل endpoint بالـ controller المناسب.
- `controllers`: منطق التعامل مع الطلب والرد (بما فيه فحص التداخل وحساب المبلغ).
- `middlewares`: دوال وسيطة مشتركة (التحقق من الـ id، الـ 404، معالجة الأخطاء).
- `utils`: دوال مساعدة صغيرة بتنستخدم بأكثر من مكان.
