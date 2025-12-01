# Organ Donation Management System

A comprehensive Node.js application for managing the complex process of organ donation, designed as a sample project for CPSC304 (Introduction to Database Systems).

## Overview

This project implements an Organ Donation Management System that facilitates the coordination between donors, recipients, hospitals, and organ banks. It features a web-based interface for managing entities and a robust backend that interfaces with an Oracle Database.

The system demonstrates advanced database concepts including:
- **CRUD Operations**: Complete management of Donors, Recipients, Hospitals, Organ Banks, and Transplants.
- **Complex Queries**: Utilization of Join, Aggregation (GROUP BY), Nested Aggregation, Division, and Projection.
- **Business Logic**: Matching system for pairing donors with recipients and managing organ inventory.

## Technology Stack

- **Backend**: Node.js, Express.js
- **Database**: Oracle Database
- **Driver**: `oracledb` (Oracle Database Node.js Driver)
- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Environment**: Linux (tested with Oracle Instant Client)

## Prerequisites

Before running the application, ensure you have the following installed:

1.  **Node.js**: [Download and install Node.js](https://nodejs.org/).
2.  **Oracle Database**: You need access to an Oracle Database instance (local or remote).
3.  **Oracle Instant Client**: Required for the `oracledb` driver to communicate with the database.
    - The application is configured to look for libraries in `/opt/oracle/instantclient`.
    - Ensure your `LD_LIBRARY_PATH` includes the Instant Client directory.

## Installation & Setup

1.  **Clone the Repository**
    ```bash
    git clone <repository_url>
    cd node_demo_project
    ```

2.  **Install Dependencies**
    ```bash
    npm install
    ```

3.  **Configure Environment Variables**
    Create a `.env` file in the root directory with your database credentials. You can reference `utils/envUtil.js` for expected variables, typically:
    ```env
    DB_USER=<your_db_username>
    DB_PASSWORD=<your_db_password>
    DB_CONNECTION_STRING=<your_connection_string>
    PORT=65534
    ```

4.  **Initialize Database**
    Run the SQL script `final.sql` in your Oracle Database to create the necessary tables and populate them with sample data.
    - This script handles the creation of tables like `Donors`, `Hospital`, `Organ_Bank`, `Matching_System`, etc.
    - It also includes triggers and initial seed data.

## Running the Application

### Local Start
To start the server locally:
```bash
node server.js
# OR use the provided script
./local-start.sh
```

### Remote Start
If running on a remote server (e.g., UBC Undergraduate servers):
```bash
./remote-start.sh
```

Once the server is running, access the application at:
`http://localhost:65534/` (or the port specified in your `.env` file).

## Database Schema

The system uses a relational database schema designed to capture the intricacies of organ donation:

- **Donors**: Stores information about individuals registered to donate organs.
- **Recipient_Pairs_With_Donor**: Potential recipients waiting for organs.
- **Hospital**: Medical facilities performing transplants and donations.
- **Organ_Bank**: Facilities for storing harvested organs.
- **Organ_Transplant**: Records of transplant procedures.
- **Matching_System**: Logic/Table linking compatible donors and recipients.
- **Organ_Stores**: Inventory of organs in banks.
- **Consent_Gives**: Legal consent records for donors.
- **Receives**: Relation linking transplants to recipients.
- **Donation**: Records of donation events at hospitals.

## Features & Usage

The application provides a web interface with the following modules:

### 1. Donor Management (`/donors`)
- View, add, update, and delete donor records.
- **Advanced Feature**: Projection - Select specific columns to view (e.g., Name, Organ Type).
- **Advanced Feature**: Nested Aggregation - Find donors older than the average age of their blood group.

### 2. Recipient Management (`/recipients`)
- Manage recipient details and requirements.
- **Advanced Feature**: Aggregation - View the count of recipients grouped by blood type.

### 3. Transplant Operations (`/transplants`)
- Record and track organ transplants.
- **Advanced Feature**: Join - List hospitals that have performed specific transplants.

### 4. Organ Banks (`/banks`)
- Manage organ bank facilities.
- **Advanced Feature**: Division - Identify "Complete Organ Banks" (banks that store all types of organs or meet specific criteria).

### 5. Hospitals (`/hospitals`)
- Manage hospital information and capacity.

### 6. Matching System (`/matches`)
- View potential matches between donors and recipients based on organ type and compatibility.

## Project Structure

```
.
├── appController.js   # Express Router and API Endpoints
├── appService.js      # Business Logic and Database Interactions
├── db.js             # Database Connection Configuration
├── server.js         # Entry Point
├── final.sql         # SQL Script for Schema & Data
├── public/           # Frontend Static Files (HTML, CSS, JS)
├── scripts/          # Helper Scripts
└── utils/            # Utility Functions (e.g., Environment Loading)
```

## Authors
- Zoe Yuan

## License
ISC
