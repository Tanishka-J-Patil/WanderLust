Wanderlust

A full-stack travel listing web app where you can discover, share, and review places to stay. Think of it as a personal Airbnb clone built from scratch to learn the full web development stack.
What it does

Browse property/stay listings from other users
Sign up, log in, and manage your own listings
Upload photos for your listings (stored on Cloudinary)
Leave reviews on listings you've visited
Only the owner can edit or delete their listing
Only the review author can delete their review

Tech Stack
Backend

Node.js + Express.js
MongoDB + Mongoose
Passport.js (local strategy) for auth
express-session + connect-flash for sessions and notifications
Joi for server-side validation
Cloudinary + Multer for image uploads
dotenv for environment config

Frontend

EJS templates with ejs-mate layouts
Served static files via Express

Architecture

MVC pattern — models, views, and controllers are all separated
RESTful routing throughout
Getting Started

Clone the repo
git clone https://github.com/Tanishka-J-Patil/wanderlust.git

cd wanderlust
Install dependencies

npm install

Create a .env file in the root with:

CLOUD_NAME=your_cloudinary_cloud_name
CLOUD_API_KEY=your_api_key
CLOUD_API_SECRET=your_api_secret
SECRET=your_session_secret

Seed the database (optional)

node init/index.js

Start the server

node app.js
App runs on http://localhost:8080

Make sure MongoDB is running locally before starting.


