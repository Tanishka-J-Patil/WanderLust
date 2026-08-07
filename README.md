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
 password: String
}
```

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
ATLASDB_URL=your_mongodb_connection_string

SECRET=your_secret_key

CLOUD_NAME=your_cloudinary_name

CLOUD_API_KEY=your_cloudinary_api_key

CLOUD_API_SECRET=your_cloudinary_api_secret

MAP_TOKEN=your_mapbox_token
```

## 5️⃣ Run Application

```bash
node app.js
```

or

```bash
nodemon app.js
```

## 6️⃣ Open Browser

```text
http://localhost:8080
```

---

# ☁️ Deployment

The application is deployed using:

- Render (Backend Hosting)
- MongoDB Atlas (Database Hosting)
- Cloudinary (Image Storage)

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
