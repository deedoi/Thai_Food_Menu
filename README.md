# 🍱 Thai Food Ordering & Kitchen Management System
### ร้านอาหารตามสั่ง (QR-Based Ordering)

A comprehensive, local-run web application designed for small Thai restaurants (Made-to-Order shops). This system streamlines the process from customer ordering via QR codes to kitchen management and payment tracking.

---

## ✨ Key Features

### 📱 For Customers (Mobile-First)
*   **QR-Based Access:** Customers scan a table-specific QR code to open the menu.
*   **Dynamic Menu:** Compact 2-column layout showing Thai dishes with prices and descriptions.
*   **Customization (Extras):** Option to add extras like Special (พิเศษ), Fried Egg (ไข่ดาว), or Omelet (ไข่เจียว).
*   **Cart Review:** Detailed preview before ordering with "+" and "-" quantity controls and a "Cancel" option.
*   **Cumulative Table Bill:** Customers can see all their orders for the current sitting summed up in one bill.
*   **Real-time Notifications:** Instant pop-up alerts on the customer's phone when a specific dish is cooked and ready to serve.
*   **Payment Choice:** Select between **Cash** or **QR Scan** directly from the receipt page.
*   **Interactive Payment QR:** Pulsing QR code display with a "Long press to save" feature for easy banking app usage.

### 👨‍🍳 For the Kitchen (Vendor Dashboard)
*   **Optimized Queue View:** Side-by-side table layout to minimize scrolling.
*   **Smart Aggregation:** Identical items are grouped (e.g., "3x กะเพราหมูสับ") for faster cooking.
*   **Itemized Serving:** Mark individual dishes as "Done" with a green checkmark to track serving progress.
*   **High-Visibility Billing Alerts:** Large, blinking "CASH" or "PAID QR" icons appear at the center of the table pane when a customer selects a payment method.
*   **Table Finalization:** Keep order details visible for reference until the table is explicitly "Closed" after payment.
*   **Management Tools:** 
    *   Change dashboard password from within the app.
    *   Upload and update the restaurant's payment QR code image directly.
    *   Generate and print table-specific QR codes.

---

## 🛠️ Tech Stack
*   **Backend:** Node.js, Express.js
*   **Frontend:** HTML5, CSS3 (Bootstrap 5), JavaScript (Vanilla)
*   **Templating:** EJS
*   **File Handling:** Multer (for QR uploads)
*   **Data Storage:** Local JSON files (no external database required)

---

## 🚀 Setup & Installation

### 1. Prerequisites
Ensure you have [Node.js](https://nodejs.org/) installed on your machine.

### 2. Install Dependencies
Clone this repository or download the files, then open your terminal in the project folder and run:
```bash
npm install
```

### 3. Start the Server
Run the following command to start the system:
```bash
node server.js
```
The console will show your local server URL (e.g., `http://localhost:3000`).

---

## 📖 Usage Guide

### Vendor Setup
1.  **Generate Table QR Codes:** Visit `http://localhost:3000/qr` and print the codes for your tables.
2.  **Upload Payment QR:** Go to the Dashboard (`/dashboard`), login (default: `password123`), and click **"Update QR"** to upload your PromptPay/Bank image.
3.  **Security:** Use the **"Password"** button to change the default password.

### Customer Ordering
1.  Customer scans the QR code on Table 1.
2.  Selects dishes, adds extras, and reviews the cart.
3.  Clicks **"Confirm Order"**.
4.  Stays on the **Receipt Summary** page to watch for serving alerts.

### Kitchen Workflow
1.  Cook sees new orders appear in the table pane.
2.  As dishes are cooked, click the small green **"✓"** to notify the customer.
3.  Once all items are done, click **"ALL DONE"**.
4.  When the customer chooses a payment method, a large alert will blink on the table pane.
5.  After collecting payment, click **"Close Table"** to clear the pane.

---

## 📂 Project Structure
*   `server.js`: Main application logic and routing.
*   `data/`: Stores `menu.json` (dishes), `orders.json` (order history), and `config.json` (settings).
*   `views/`: EJS templates for the Menu, Dashboard, Receipt, and QR pages.
*   `public/`: Static assets, including the uploaded `payment-qr.png`.

---

## 🍱 Customizing the Menu
You can easily add your own dishes or change prices by editing `data/menu.json`. The server will reload the new data on the next page refresh.

```json
{
  "id": 1,
  "name": "กะเพราหมูสับ",
  "price": 40,
  "category": "Main Dish",
  "description": "Holy Basil with Minced Pork"
}
```

---

## 📝 License
Feel free to use and modify this project for your own restaurant or shop!
