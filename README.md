# Education Web

Frontend ของระบบสารสนเทศนิสิต ใช้งานร่วมกับ backend `education-api` สำหรับผู้ดูแลระบบ อาจารย์ และนิสิต โดย source code ชุดเดียวกันสามารถ build เป็นแอป 2 โหมดได้:

- `staff` สำหรับ role `admin` และ `teacher`
- `student` สำหรับ role `student`

ระบบครอบคลุมการค้นหาและจัดการข้อมูลนิสิต การมอบหมายอาจารย์ที่ปรึกษา การนำเข้าข้อมูล/ผลการเรียน การซิงค์ข้อมูล การดูผลการเรียนและโครงสร้างหลักสูตร ตลอดจนการจำลองผลการเรียน

## เทคโนโลยีหลัก

- React 19 และ TypeScript 6
- Vite 8
- Ant Design 6, Ant Design Icons และ Ant Design Plots
- React Router 7
- Axios ผ่าน instance กลางที่ `src/config/axios.ts`
- Day.js
- Leaflet และ React Leaflet
- npm และ `package-lock.json`

การโหลดข้อมูลใช้ hook `useAsyncData` และฟอร์มใช้ Ant Design Form ทั้งแอป ไม่ควรเพิ่มไลบรารี data/form อื่น (เช่น React Query, React Hook Form, Zod) เฉพาะบางหน้า

## ความสามารถของระบบ

| กลุ่มผู้ใช้ | ความสามารถหลัก |
|---|---|
| `admin` | ดูและจัดการข้อมูลนิสิตระดับภาควิชา/คณะ, กำหนดอาจารย์ที่ปรึกษา, นำเข้านิสิตและผลการเรียน, ซิงค์ข้อมูล, จัดการ master data และใช้เครื่องคำนวณผลการเรียน |
| `teacher` | ดูนิสิตในที่ปรึกษา/ภาควิชา/คณะ, ดูรายละเอียด ผลการเรียน หลักสูตร และ Note ของนิสิต รวมถึงใช้เครื่องคำนวณผลการเรียน |
| `student` | ดูภาพรวมผลการเรียน, ดูโครงสร้างหลักสูตรและวิชาที่ไม่ผ่าน, แก้ไขข้อมูลติดต่อ และจำลองผลการเรียนของตนเอง |

กลุ่มรายการนิสิตที่รองรับคือ `advisor`, `department` และ `faculty` และสามารถเติมสถานะ `graduated` ใน URL เพื่อดูนิสิตที่สำเร็จการศึกษาได้

## สิ่งที่ต้องมี

- Node.js `^20.19.0` หรือ `>=22.12.0` ตามข้อกำหนดของ Vite 8
- npm
- backend `education-api` ที่ browser เข้าถึงได้

## เริ่มต้นใช้งาน

ติดตั้ง dependency จาก root ของ repository:

```sh
npm ci
```

สร้างไฟล์ env ของเว็บ Staff จากตัวอย่าง:

```sh
cp .env.localdeploy.private.example .env.localdeploy.private
```

รัน Staff และ Student แยกกันได้ด้วย terminal คนละหน้าต่าง:

```sh
npm run dev:private
npm run dev:public
```

- Staff: http://localhost:3001
- Student: http://localhost:3002

ทั้งสองคำสั่งใช้ค่าเดียวกับการทดสอบ deploy ในเครื่อง คือเรียก API ที่พอร์ต 3009 และใช้ Mock Login

`npm run dev` ทำงานเหมือน `npm run dev:private`

## Environment variables

| ไฟล์ | ใช้กับ | Commit |
|---|---|---|
| `.env.private` | production ของเว็บ staff (`Dockerfile.private`) | ไม่ (ตัวอย่าง `.env.private.example`) |
| `.env.public` | production ของเว็บนิสิต (`Dockerfile.public`) | ไม่ (ตัวอย่าง `.env.public.example`) |
| `.env.localdeploy.private` | `npm run dev`, `npm run dev:private` และ `npm run docker:up` | ไม่ (ตัวอย่าง `.env.localdeploy.private.example`) |
| `.env.localdeploy.public` | `npm run dev:public` | ใช่ ไม่มีค่าลับ |

ค่าเฉพาะเครื่องให้ใส่ใน `.env.localdeploy.private.local` หรือ `.env.localdeploy.public.local` ซึ่งจะไม่ถูก commit

Staff ใช้ `VITE_AUTH_PROVIDER=portal` บน production แต่ใช้ `mock` ในเครื่อง เพราะ ENG Main ส่งกลับมาที่ localhost ไม่ได้ ส่วนเว็บนิสิตใช้ `mock` ทั้งสองที่

| ตัวแปร | จำเป็น | รายละเอียด |
|---|---|---|
| `VITE_API_URL` | ใช่ | Base URL ที่ Axios ใช้เรียก backend เช่น `http://localhost:8000/api` หรือ `/api` เมื่อใช้ proxy |
| `VITE_APP_MODE` | ใช่ | โหมดของ bundle: `staff` หรือ `student` |
| `VITE_AUTH_PROVIDER` | ไม่ | `portal` (ค่าเริ่มต้น) เข้าสู่ระบบผ่าน KU All Login ที่ ENG Main · `mock` ใช้ `/mock-login` และ `/auth/callback` บนเครื่องตัวเอง |
| `VITE_PORTAL_LOGIN_URL` | ไม่ | หน้า ENG Main ที่ส่งผู้ใช้ไปเมื่อยังไม่ได้เข้าสู่ระบบหรือ session หมด (ค่าเริ่มต้น `https://office.eng.kps.ku.ac.th/eng-main/home`) |
| `VITE_PORTAL_LOGOUT_URL` | ไม่ | หน้าที่ไปหลังกดออกจากระบบ; เว้นว่าง = `VITE_PORTAL_LOGIN_URL` |
| `VITE_BASE_PATH` | ไม่ | Subpath ที่ใช้ deploy เช่น `/education`; เว้นว่างเมื่อ deploy ที่ root |
| `VITE_MOCK_LOGIN_ENABLED` | ไม่ | เปิด `/mock-login` สำหรับ staff เมื่อมีค่า `true` (ใช้ได้เฉพาะ `VITE_AUTH_PROVIDER=mock`); ควรใช้เฉพาะ local/dev/staging |
| `VITE_API_PROXY_TARGET` | ไม่ | Target ของ Vite dev proxy เช่น `http://localhost:8000` |
| `VITE_API_PROXY_PATH` | ไม่ | Path ที่ Vite proxy ไปยัง target เช่น `/api`; proxy จะทำงานเมื่อกำหนดทั้ง target และ path |

ตัวอย่างการใช้ dev proxy:

```env
VITE_API_URL=/api
VITE_API_PROXY_TARGET=http://localhost:8000
VITE_API_PROXY_PATH=/api
```

ตัวแปร `VITE_*` ทั้งหมดถูกเปิดเผยใน browser จึงห้ามเก็บ secret, private key หรือ credential ไว้ในตัวแปรเหล่านี้

## Authentication และ Authorization

**Portal (`VITE_AUTH_PROVIDER=portal`)** — staff เข้าสู่ระบบด้วย KU All Login ผ่าน ENG Main

1. ยังไม่มี token → `RoleRedirect` พาไป `VITE_PORTAL_LOGIN_URL`
2. ผู้ใช้กด tile ของระบบใน ENG Main → กลับมาที่ `/auth/portal/{admin|teacher}?exchangeToken=…&intranetToken=…`
3. `PortalLogin` ลบ token ออกจาก URL ทันที แล้วส่งให้ `POST /auth/portal-login` (ครั้งเดียว — exchangeToken ใช้ซ้ำไม่ได้) ได้ JWT ของระบบกลับมา
4. เข้าสู่ระบบด้วย role ที่กดมา (`current_role` จาก `/me`) และยังสลับ role ได้จากเมนูมุมขวาบน
5. Request ที่แนบ token แล้วได้ 401 (เช่น session ถูกยกเลิกที่ ENG Main) → Axios interceptor ล้าง token แล้วพากลับ ENG Main
6. ออกจากระบบ → `POST /auth/logout` (ปิด session ของระบบนี้เท่านั้น ระบบอื่นใน Portal ยังใช้งานได้) แล้วไป `VITE_PORTAL_LOGOUT_URL`

ถ้าเข้าสู่ระบบไม่สำเร็จ หน้า `PortalLogin` จะแสดงข้อผิดพลาดพร้อมปุ่มกลับไปที่ Portal โดยไม่ redirect อัตโนมัติ (กันวนลูป)

**Mock (`VITE_AUTH_PROVIDER=mock`)** — สำหรับ local

1. ระบบรับ token จาก `/auth/callback?token=...`
2. `AuthContext` บันทึก token ใน `auth_token` แล้วเรียก `GET /me`

ทั้งสองแบบ ข้อมูลผู้ใช้และ role ปัจจุบันถูกเก็บใน `auth_user` และ `current_role` และ Axios interceptor แนบ Bearer token จาก local storage ให้ทุก request

สิทธิ์ route ถูกตรวจด้วย `ProtectedRoute`, `StudentAuthenticatedRoute` และ `StudentRouteGuard` การซ่อนเมนูเป็นเพียงส่วนแสดงผลและไม่ใช้แทน route guard

| Route หลัก | Role |
|---|---|
| `/students/advisor` | `teacher` |
| `/students/department`, `/students/faculty` | `teacher`, `admin` |
| `/advisor-assignments` | `admin` |
| `/student-imports`, `/grade-imports`, `/sync` | `admin` |
| `/master-data/*` | `admin` |
| `/grade-calculator` | `teacher`, `admin` |
| `/student/home`, `/student/profile`, `/student/grades`, `/student/grade-calculator` | `student` ใน student mode |

Mock Login สำหรับ staff ใช้ได้เมื่อ `VITE_AUTH_PROVIDER=mock` และ `VITE_MOCK_LOGIN_ENABLED=true` ส่วน student mode มี route `/student/mock-login` แยกต่างหากตาม flow ปัจจุบัน production ต้อง build ด้วย `VITE_AUTH_PROVIDER=portal` (backend ปิด mock login เองเมื่อ `APP_ENV=production`)

## การเชื่อมต่อ API

- เรียก API ผ่าน default export จาก `src/config/axios.ts` เท่านั้น
- Backend ส่วนใหญ่ตอบกลับในรูปแบบ `{ success, message, data }`
- service จะ unwrap `response.data.data` ก่อนส่ง domain data ให้ UI
- ชื่อ field ใน payload ใช้รูปแบบ `snake_case` ตาม backend
- token ถูกแนบโดย Axios interceptor ไม่ต้องเพิ่ม Authorization header ในแต่ละ service
- error ตอบกลับเป็น `{ success: false, code?, message, errors?, request_id? }` interceptor แปลง error ของไฟล์ดาวน์โหลด (Blob) ให้อยู่ในรูปแบบเดียวกัน และจัดการ 401 ให้จุดเดียว

## โครงสร้างโปรเจกต์

```text
src/
├── pages/          # หน้าระดับ route และการประสานงานของแต่ละหน้า
├── features/       # โมดูลตาม domain เช่น students, imports, masterData
├── components/     # component ที่ใช้ร่วมกันและ route guards
│   └── custom/     # UI primitive เฉพาะของแอป
├── layouts/        # layout หลักของแอป
├── context/        # AuthContext และ AddressMasterDataContext
├── services/       # API operations แยกตาม domain
├── config/         # Axios และ app mode configuration
├── types/          # request, response และ shared domain types
├── hooks/          # custom hooks ที่ใช้ข้าม feature
├── utils/          # utility functions
├── assets/         # asset ที่ import ผ่าน source code
└── styles.css      # global styles หลัก

public/             # static files ที่เสิร์ฟตรง
docker/             # nginx configuration
```

Route declarations รวมอยู่ที่ `src/App.tsx` และหน้าที่ผูกกับ route ถูก lazy-load ผ่าน `React.lazy`/`Suspense`

## คำสั่งที่ใช้บ่อย

```sh
npm run dev          # Vite development server
npm run dev:private  # staff mode ที่พอร์ต 3001
npm run dev:public   # student mode ที่พอร์ต 3002
npm run lint         # ตรวจด้วย ESLint
npm run build        # TypeScript project build และ Vite production build
npm run preview      # preview ไฟล์ใน dist/
npm run docker:up    # build และเปิด staff/student containers
npm run docker:down  # หยุดและนำ containers ของ compose project ลง
```

ก่อนส่งงานต้องรันอย่างน้อย:

```sh
npm run lint
npm test
npm run build
```

## Version

ท้ายเมนูด้านซ้ายแสดง version ที่ deploy อยู่ เช่น `v1.0.0` และแสดง git commit เช่น `fa82648` เมื่อชี้เมาส์ที่เลขนั้น เลข version มาจาก `version` ใน `package.json` (เพิ่มด้วย `npm version <เลข> --no-git-tag-version` ทุกครั้งที่ออกรุ่นใหม่) ส่วน commit อ่านจาก `.git` เองตอน build

## Docker

`docker compose` จะ build source เดียวกันเป็น 2 images และเสิร์ฟด้วย Nginx:

- `education-web-staff` ที่ http://localhost:3001
- `education-web-student` ที่ http://localhost:3002

เริ่มและหยุดระบบ:

```sh
npm run docker:up
npm run docker:down
```

กำหนด API URL ขณะสั่ง compose ได้ผ่าน environment variable `VITE_API_URL`; หากไม่กำหนดจะใช้ `http://localhost:8000/api` ค่า Vite ถูกฝังลง bundle ตอน build ดังนั้นเมื่อเปลี่ยนค่าต้อง build image ใหม่

Nginx ตั้งค่า SPA fallback ไปยัง `index.html` เพื่อรองรับการเปิด React Router route โดยตรง

## แนวทางพัฒนา

- ใช้ Ant Design และรูปแบบ form/service ที่มีอยู่ก่อนสร้าง pattern ใหม่
- เก็บ network call ใน `src/services/` และใช้ shared types ใน `src/types/`
- รักษา route guards และเมนูให้สอดคล้องกันเมื่อเพิ่ม route ที่ต้องตรวจสิทธิ์
- ข้อความที่แสดงต่อผู้ใช้ใช้ภาษาไทยเป็นหลัก
- request ที่ล้มเหลว (ทั้งตอนโหลดและตอนบันทึก) แจ้งด้วย `toastApiError(error, '<สิ่งที่ทำ>ไม่สำเร็จ')` จาก `src/config/toast.ts` เท่านั้น ข้อความจะเป็น "<สิ่งที่ทำ>ไม่สำเร็จ: <เหตุผลจาก server>" และถ้าเป็น server error จะมี "(รหัสอ้างอิง: …)" ต่อท้าย ใช้รหัสนี้ค้นใน log ของ API ได้ ไม่แสดง error ตอนโหลดด้วย `Alert`
- ฟอร์มที่บันทึกข้อมูลเรียก `applyApiFieldErrors(form, error)` จาก `src/utils/apiError.ts` เพื่อแสดง error 422 ใต้ field ที่ผิด
- ทุกหน้าที่แสดงข้อมูลจาก server มี `RefreshButton` ที่หัวหน้า ปุ่มนี้ใช้ลองโหลดใหม่หลังโหลดไม่สำเร็จด้วย
- เครื่องหมาย required และ locale ไทยของ Ant Design ตั้งไว้ที่ `src/main.tsx` จุดเดียว field ที่ต้องกรอกแค่ใส่ `rules={[{ required: true, … }]}` ถ้า label อยู่นอก `Form.Item` ให้ใช้ `renderRequiredFormMark`
- หลีกเลี่ยงการแก้ไฟล์ generated เช่น `dist/` และ dependency ใน `node_modules/`

รายละเอียด convention และข้อกำหนดการแก้โค้ดเพิ่มเติมอยู่ใน [AGENTS.md](AGENTS.md)
