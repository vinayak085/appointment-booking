## 1. What was Chosen & Why

### Backend Architecture: ES Modules & MVC
* **Decision**: Implemented Express using native ES Modules (`import/export`) and structured the app into Model-View-Controller layers.
* **Why**: Native ES Modules align the backend syntax perfectly with frontend React code, improving modularity and codebase readability. The MVC pattern decouples DB models, API routers, and business logic cleanly.

### Timezone Storage: UTC Storage + Client-Side Localization
* **Decision**: All date-times are saved in MongoDB as UTC ISO strings. The frontend parses dates and automatically renders them in the user's localized timezone (`Intl.DateTimeFormat`). We also auto-detect the timezone during user registration.
* **Why**: Storing dates in UTC is standard industry practice, preventing server database offset conflicts and allowing multi-timezone scheduling (e.g., a provider in New York hosting a client in Delhi).

---

## 2. Weaknesses in the Current Code

### 1. Date Filtering Offset Discrepancies
* **Weakness**: When a client filters by date (e.g., `date=2026-07-16`), the backend queries slots where the start time is between UTC `2026-07-16T00:00:00Z` and UTC `2026-07-16T23:59:59Z`.
* **Impact**: If a client is in timezone UTC+5:30 (India) or UTC-5:00 (New York), some slots starting early in the morning or late at night on July 16th (local time) won't show up because they fall on the preceding or succeeding UTC date.

### 2. Client-Side JWT Storage (XSS Risk)
* **Weakness**: Access tokens (JWTs) are stored in browser `localStorage`.
* **Impact**: While standard for simple apps, this makes the application susceptible to Cross-Site Scripting (XSS) attacks if third-party malicious scripts are injected into the frontend.

### 3. Missing Real-Time Updates
* **Weakness**: Providers and users must refresh the dashboard page to see updated slot statuses or bookings.
* **Impact**: Users could click booking buttons on slots that have just been booked by another client, causing frequent validation error banners.

---

## 3. What to Improve with More Time

### 1. Timezone-Aware Backend Date Querying
* Modify the `GET /slots` API to accept a timezone parameter from the client (e.g., `?date=2026-07-16&timezone=Asia/Kolkata`).
* Calculate the UTC bounds relative to the user's specific timezone:
  ```javascript
  // Example implementation
  const clientStart = new Date(`${date}T00:00:00`);
  // Convert local day start/end boundaries dynamically to UTC equivalent dates before executing DB find
  ```