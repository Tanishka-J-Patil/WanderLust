# 🌍 Wanderlust - Travel Listing & Booking Platform

![Node.js](https://img.shields.io/badge/Node.js-22.x-green)
![Express.js](https://img.shields.io/badge/Express.js-Backend-black)
![MongoDB](https://img.shields.io/badge/MongoDB-Database-green)
![Cloudinary](https://img.shields.io/badge/Cloudinary-Image%20Storage-blue)
![License](https://img.shields.io/badge/License-MIT-yellow)

---

# ✨ Airbnb-Inspired Travel Accommodation Platform

Wanderlust is a full-stack travel accommodation platform inspired by Airbnb that allows users to explore destinations, create property listings, upload images, leave reviews, and manage travel stays through a secure and user-friendly interface.

The application follows the MVC (Model-View-Controller) architecture and implements secure authentication, authorization, image management, and cloud database integration.

---

## 🚀 Live Demo

🔗 https://wanderlust-h0hr.onrender.com


## 📸 Project Screenshots

### 🏠 Home Page

_Add screenshot here_

### 🏡 Listing Details Page

_Add screenshot here_

### ➕ Create Listing

_Add screenshot here_

### ⭐ Reviews & Ratings

_Add screenshot here_

---

## 📖 Project Overview

Wanderlust enables travelers to discover unique accommodations while allowing property owners to list and manage their stays.

Users can:

- Browse travel destinations
- Create and manage property listings
- Upload accommodation images
- Add reviews and ratings
- Securely register and log in
- Edit and delete their own listings
- Manage reviews with ownership control

---

# ✨ Features

## 👤 User Authentication

- User Registration
- User Login
- User Logout
- Session-Based Authentication
- Password Hashing using Passport Local Mongoose
- Flash Messages for Authentication Feedback

---

## 🏡 Listing Management

- Create New Listings
- View All Listings
- View Individual Listings
- Edit Existing Listings
- Delete Listings
- Category-Based Organization
- Owner-Based Listing Control

---

## 📷 Image Uploads

- Upload Property Images
- Cloudinary Integration
- Cloud-Based Image Storage
- Automatic Image URL Management
- Optional listing photo galleries; the existing main image remains the cover

---

## ⭐ Reviews & Ratings

- Add Reviews
- Delete Reviews
- Star Rating System
- Review Ownership Verification

---

## 🔐 Authorization

- Only Listing Owners Can Edit Listings
- Only Listing Owners Can Delete Listings
- Only Review Authors Can Delete Reviews
- Route Protection Middleware

---

## 🛡️ Security Features

- Passport Authentication
- Session Management
- Password Hashing
- Authorization Middleware
- Authentication Middleware
- Joi Data Validation
- MongoDB Session Store
- Error Handling Middleware
- Protected Routes

---

# 🛠️ Tech Stack

## Frontend

- HTML5
- CSS3
- JavaScript
- Bootstrap 5
- EJS

---

## Backend

- Node.js
- Express.js

---

## Database

- MongoDB Atlas
- Mongoose ODM

---

## Authentication

- Passport.js
- Passport Local
- Passport Local Mongoose

---

## Cloud Services

- Cloudinary

---

## Additional Packages

- Multer
- Multer Storage Cloudinary
- Connect Flash
- Connect Mongo
- Express Session
- Method Override
- Joi
- Dotenv

---

# 🏗️ System Architecture

```text
                    ┌─────────────┐
                    │    User     │
                    └──────┬──────┘
                           │
                           ▼
                 ┌──────────────────┐
                 │   EJS Frontend   │
                 └────────┬─────────┘
                          │
                          ▼
                 ┌──────────────────┐
                 │ Express.js Server│
                 └────────┬─────────┘
                          │
         ┌────────────────┼────────────────┐
         ▼                                 ▼

┌──────────────────┐          ┌──────────────────┐
│ Passport.js Auth │          │   Cloudinary     │
│ Authentication   │          │ Image Storage    │
└──────────────────┘          └──────────────────┘

                          │
                          ▼

                 ┌──────────────────┐
                 │ MongoDB Atlas    │
                 │ Listings         │
                 │ Reviews          │
                 │ Users            │
                 └──────────────────┘
```

---

# 🔄 Application Workflow

```text
User Registration/Login
          │
          ▼
Browse Listings
          │
          ▼
View Listing Details
          │
          ▼
Add Reviews & Ratings
          │
          ▼
Create/Edit/Delete Listings
          │
          ▼
Upload Images to Cloudinary
          │
          ▼
Store Data in MongoDB Atlas
```

---

# 🔗 RESTful Routes

| Method | Route | Description |
|----------|----------|-------------|
| GET | /listings | View all listings |
| GET | /listings/:id | View single listing |
| POST | /listings | Create listing |
| GET | /listings/new | Create listing page |
| GET | /listings/:id/edit | Edit listing page |
| PUT | /listings/:id | Update listing |
| DELETE | /listings/:id | Delete listing |
| POST | /listings/:id/reviews | Add review |
| DELETE | /listings/:id/reviews/:reviewId | Delete review |
| GET | /signup | User registration |
| POST | /signup | Register user |
| GET | /login | Login page |
| POST | /login | Authenticate user |
| GET | /logout | Logout user |

---

# 📂 Project Structure

```text
wanderlust/
│
├── controllers/
│   ├── listings.js
│   ├── reviews.js
│   └── users.js
│
├── models/
│   ├── listing.js
│   ├── review.js
│   └── user.js
│
├── routes/
│   ├── listing.js
│   ├── review.js
│   └── user.js
│
├── views/
│   ├── listings/
│   ├── users/
│   ├── layouts/
│   └── includes/
│
├── public/
│   ├── css/
│   ├── js/
│   └── images/
│
├── middleware.js
├── schema.js
├── cloudConfig.js
├── app.js
├── package.json
├── .env
└── README.md
```

---

# 🗄️ Database Design

## User Schema

```javascript
{
 username: String,
 email: String,
 password: String,
 role: "user" | "admin"
}
```

The role defaults to `user`; administrators are provisioned manually with the `user:role` command above.

---

## Listing Schema

```javascript
{
 title: String,
 description: String,
 image: Object,
 price: Number,
 location: String,
 country: String,
 category: String,
 owner: ObjectId,
 reviews: [ObjectId]
}
```

---

## Review Schema

```javascript
{
 comment: String,
 rating: Number,
 author: ObjectId
}
```

---

# ⚙️ Installation Guide

## 1️⃣ Clone Repository

```bash
git clone https://github.com/YOUR_USERNAME/Wanderlust.git
```

## 2️⃣ Navigate to Project

```bash
cd Wanderlust
```

## 3️⃣ Install Dependencies

```bash
npm install
```

## 4️⃣ Create .env File

```env
ATLASDB_URL=your_mongodb_atlas_connection_string

SECRET=your_secret_key

CLOUD_NAME=your_cloudinary_name

CLOUD_API_KEY=your_cloudinary_api_key

CLOUD_API_SECRET=your_cloudinary_api_secret

MAP_TOKEN=your_mapbox_token

```

`ATLASDB_URL` must be a MongoDB Atlas connection string. The application uses this same URL for listings, users, reviews, and sessions, and will not fall back to a local MongoDB instance. For local development, store it in `.env`; for Render, configure `ATLASDB_URL` in the service's environment settings. The server will not start if the variable is missing, invalid, or the Atlas connection fails.

## 5️⃣ Run Application

```bash
npm start
```

or

```bash
nodemon app.js
```

## 6️⃣ Open Browser

```text
http://localhost:8080
```

## 🤖 Optional Multimodal AI Discovery

AI search uses Cloudflare Workers AI from the existing Node.js application; it does not require another Render service, public URL, Python server, or local AI port. Text and image embeddings use `@cf/google/embeddinggemma-2`. Ordinary browsing and keyword search remain available when AI credentials are missing or Cloudflare is unavailable.

For the deployed Render service, set `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in Render's environment settings. The token must have Workers AI permissions. Keep credentials server-side and never commit `.env` or credentials to the repository. Keep the Cloudflare account on Workers Free: its 10,000-Neuron daily allocation is shared across the account, and requests fail when the free quota is exhausted. Do not upgrade to Workers Paid or enable paid overages.

The existing `listing_ai_features` collection stores only AI metadata. New and edited listings continue to be indexed in the background; failures are logged and do not block listing changes. Existing stale metadata can be refreshed manually from an environment with the Render credentials:

```bash
npm run index:ai
```

The indexing script only refreshes stale AI metadata records, does not run at application startup, and never modifies Listing documents. It stops scheduling more work after a provider failure. Search-time indexing also refreshes stale metadata as needed.

## 🛡️ Admin AI Trust Review & Results

The admin tools are restricted to accounts with an explicitly assigned `admin` role. Existing accounts remain regular users unless an operator promotes them. With the app's Atlas connection configured locally, assign a role with:

```bash
npm run user:role -- <existing-username> admin
```

Use `user` instead of `admin` to revoke the role. The command updates only the selected account's role. Admins can open **AI Trust & Results** to scan every existing listing and review actual, explainable signals including duplicate/similar photos, potentially duplicate listing details, category price outliers, content mismatches, and missing information. Dashboard counts come from the latest completed scan; they are not accuracy or fraud-probability metrics. Admin decisions are human-only and never automatically edit a listing, remove content, or suspend an account. Clarification requests are recorded for the admin and are not emailed automatically.

To securely reset the existing `Jyoti` administrator account's password against the configured Atlas database, run `node scripts/resetAdminPassword.js` in a local interactive terminal. Enter and confirm the new password at the hidden prompts; do not pass it as a command-line argument. The script uses the existing passport-local-mongoose password hashing and verifies the saved password without changing the account role.

Hosts can run a non-blocking AI check from the create/edit listing forms. It compares the draft against the existing catalog and checks whether photos align with the listing details and selected property category. Results use concise warnings and potential photo matches; hosts can revise details or photos and rerun the check. The check never creates, rejects, or modifies a listing.

---

# ☁️ Deployment

The application is deployed using:

- Render (Backend Hosting)
- MongoDB Atlas (Database Hosting)
- Cloudinary (Image Storage)

Set `ATLASDB_URL` in the Render environment using the same Atlas database configured for local development. Do not use a localhost MongoDB URL. The existing Render web service calls Cloudflare Workers AI server-to-server using the Render environment variables above; the website's public URL and port remain unchanged. Keep the account on Workers Free so quota exhaustion fails closed instead of creating paid overages.

Listings keep their existing `image` as the cover. Owners can optionally add up to eight extra gallery photos per upload; JPEG, PNG, WebP, AVIF, HEIC/HEIF, GIF, BMP, and TIFF image formats are allowed (up to 10 MB per photo). Editing appends photos without replacing the cover or removing existing gallery photos.

---

# 🎓 Key Concepts Implemented

- MVC Architecture
- RESTful APIs
- CRUD Operations
- Authentication & Authorization
- Session Management
- Middleware
- Image Upload Handling
- Cloud Storage Integration
- Data Validation
- Error Handling
- Responsive Web Design

---

# 📊 Project Highlights

| Feature | Status |
|----------|--------|
| User Authentication | ✅ |
| Property Listings | ✅ |
| Reviews & Ratings | ✅ |
| Image Uploads | ✅ |
| Cloud Storage | ✅ |
| Authorization | ✅ |
| MongoDB Integration | ✅ |
| Responsive UI | ✅ |
| Deployment Ready | ✅ |

---

# 🎯 Learning Outcomes

Through this project, I gained practical experience with:

- Full Stack Web Development
- MVC Architecture
- RESTful API Development
- Authentication & Authorization
- MongoDB Database Design
- Cloudinary Integration
- Session Management
- Middleware Design
- File Upload Handling
- Error Handling
- Deployment & Hosting

---
