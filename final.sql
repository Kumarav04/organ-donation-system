
BEGIN
    EXECUTE IMMEDIATE 'DROP TABLE Receives CASCADE CONSTRAINTS';
    EXECUTE IMMEDIATE 'DROP TABLE Organ_Stores CASCADE CONSTRAINTS';
    EXECUTE IMMEDIATE 'DROP TABLE Consent_Gives CASCADE CONSTRAINTS';
    EXECUTE IMMEDIATE 'DROP TABLE Organ_Transplant CASCADE CONSTRAINTS';
    EXECUTE IMMEDIATE 'DROP TABLE Matching_System CASCADE CONSTRAINTS';
    EXECUTE IMMEDIATE 'DROP TABLE Donors CASCADE CONSTRAINTS';
    EXECUTE IMMEDIATE 'DROP TABLE Recipient_Pairs_With_Donor CASCADE CONSTRAINTS';
    EXECUTE IMMEDIATE 'DROP TABLE Organ_Bank CASCADE CONSTRAINTS';
    EXECUTE IMMEDIATE 'DROP TABLE Hospital CASCADE CONSTRAINTS';
    EXECUTE IMMEDIATE 'DROP TABLE Donation CASCADE CONSTRAINTS';
EXCEPTION
    WHEN OTHERS THEN NULL;
END;
/

--Create Table commands-----
-- Hospital
CREATE TABLE Hospital (
    Hospital_ID INT PRIMARY KEY,
    Name VARCHAR(255) NOT NULL,
    Location VARCHAR(255) NOT NULL,
    Capacity INT CHECK (Capacity >= 0)
);

-- Organ Bank
CREATE TABLE Organ_Bank (
    BankID INT PRIMARY KEY,
    Name VARCHAR(255) NOT NULL,
    Location VARCHAR(255) NOT NULL,
    Available_Organs INT CHECK (Available_Organs >= 0)
);

-- Recipients
CREATE TABLE Recipient_Pairs_With_Donor (
    Recipient_ID INT PRIMARY KEY,
    Name VARCHAR(255) NOT NULL,
    Age INT CHECK (Age >= 0),
    Contact VARCHAR(20) UNIQUE,
    Sex CHAR(1) CHECK (Sex IN ('M', 'F', 'O')),
    Organs_Required VARCHAR(255) NOT NULL,
    Blood_Group VARCHAR(5) CHECK (Blood_Group IN ('A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'))
);

-- Donors 
CREATE TABLE Donors (
    Donor_ID INT PRIMARY KEY,
    Donor_Type VARCHAR(10) CHECK (Donor_Type IN ('Living', 'Deceased')),
    Name VARCHAR(255) NOT NULL,
    Age INT CHECK (Age >= 0),
    Contact VARCHAR(20) UNIQUE,
    Sex CHAR(1) CHECK (Sex IN ('M', 'F', 'O')),
    Organs_Donated VARCHAR(255) NOT NULL,
    Blood_Group VARCHAR(5) CHECK (Blood_Group IN ('A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-')),
    Health_Status VARCHAR(255),
    Date_of_Passing DATE
);

-- Matching System
CREATE TABLE Matching_System (
    Match_ID INT PRIMARY KEY,
    Donor_ID INT NOT NULL,
    Recipient_ID INT NOT NULL,
    Organ_Type VARCHAR(50) NOT NULL,
    FOREIGN KEY (Donor_ID) REFERENCES Donors(Donor_ID),
    FOREIGN KEY (Recipient_ID) REFERENCES Recipient_Pairs_With_Donor(Recipient_ID)
);

-- Organ Transplants
CREATE TABLE Organ_Transplant (
    Transplant_ID INT PRIMARY KEY,
    Hospital_ID INT NOT NULL,
    Match_ID INT NOT NULL,
    Transplant_Date DATE NOT NULL,
    Status VARCHAR(50) CHECK (Status IN ('Pending', 'Completed', 'Cancelled')),
    FOREIGN KEY (Hospital_ID) REFERENCES Hospital(Hospital_ID),
    FOREIGN KEY (Match_ID) REFERENCES Matching_System(Match_ID) ON DELETE CASCADE
);

-- Consent Records
CREATE TABLE Consent_Gives (
    Donor_ID INT NOT NULL,
    Type VARCHAR(50) NOT NULL,
    Consent_Date DATE NOT NULL,
    Provider VARCHAR(255) NOT NULL,
    PRIMARY KEY (Donor_ID, Type, Consent_Date),
    FOREIGN KEY (Donor_ID) REFERENCES Donors(Donor_ID)
);

-- Organ Stores
CREATE TABLE Organ_Stores (
    Bank_ID INT NOT NULL,
    Organ_ID INT NOT NULL,
    Organ_Type VARCHAR(50),
    Temperature DECIMAL(5,2) CHECK (Temperature BETWEEN -80 AND 10),
    Expiry_Date DATE NOT NULL,
    Storage_Date DATE NOT NULL,
    PRIMARY KEY (Bank_ID, Organ_ID),
    FOREIGN KEY (Bank_ID) REFERENCES Organ_Bank(BankID)
);

-- Trigger: Expiry date must be after storage date
CREATE OR REPLACE TRIGGER check_expiry_date
BEFORE INSERT OR UPDATE ON Organ_Stores
FOR EACH ROW
BEGIN
    IF :NEW.Expiry_Date <= :NEW.Storage_Date THEN
        RAISE_APPLICATION_ERROR(-20001, 'Expiry Date must be after Storage Date.');
    END IF;
END;
/

-- Receives relation
CREATE TABLE Receives (
  Transplant_ID INT NOT NULL,
  Recipient_ID INT NOT NULL,
  PRIMARY KEY (Transplant_ID, Recipient_ID),
  FOREIGN KEY (Transplant_ID) REFERENCES Organ_Transplant(Transplant_ID) ON DELETE CASCADE,
  FOREIGN KEY (Recipient_ID) REFERENCES Recipient_Pairs_With_Donor(Recipient_ID) ON DELETE CASCADE
);

-- Donors
CREATE TABLE Donation (
    Donation_ID INT PRIMARY KEY,
    Donation_Date DATE NOT NULL,
    Donor_ID INT NOT NULL,
    Hospital_ID INT NOT NULL,
    FOREIGN KEY (Donor_ID) REFERENCES Donors(Donor_ID),
    FOREIGN KEY (Hospital_ID) REFERENCES Hospital(Hospital_ID)
);

--Insert commands---
-- Hospitals
INSERT INTO Hospital VALUES (4, 'Highland Medical', 'Hillside', 250);
INSERT INTO Hospital VALUES (5, 'Sunrise Hospital', 'Sunnytown', 400);
INSERT INTO Hospital VALUES (6, 'Central Care', 'Middletown', 350);
INSERT INTO Hospital VALUES (7, 'Evergreen Health', 'Greendale', 275);
INSERT INTO Hospital VALUES (8, 'Pinewood Medical', 'Forestview', 180);

-- Organ Banks
INSERT INTO Organ_Bank VALUES (103, 'HopeBank', 'Hillside', 18);
INSERT INTO Organ_Bank VALUES (104, 'Transplant Vault', 'Sunnytown', 22);
INSERT INTO Organ_Bank VALUES (105, 'MedLife Storage', 'Middletown', 16);
INSERT INTO Organ_Bank VALUES (106, 'Guardian Bank', 'Greendale', 20);
INSERT INTO Organ_Bank VALUES (107, 'LifeCare Repository', 'Forestview', 14);

-- Recipients
INSERT INTO Recipient_Pairs_With_Donor VALUES (204, 'Diana', 42, '123-456-7890', 'F', 'Liver', 'O+');
INSERT INTO Recipient_Pairs_With_Donor VALUES (205, 'Ethan', 38, '234-567-8901', 'M', 'Heart', 'AB-');
INSERT INTO Recipient_Pairs_With_Donor VALUES (206, 'Fiona', 45, '345-678-9012', 'F', 'Lung', 'B-');
INSERT INTO Recipient_Pairs_With_Donor VALUES (207, 'George', 50, '456-789-0123', 'M', 'Kidney', 'A-');
INSERT INTO Recipient_Pairs_With_Donor VALUES (208, 'Hannah', 30, '567-890-1234', 'F', 'Pancreas', 'AB+');

-- Donors
INSERT INTO Donors VALUES (304, 'Living', 'Grace', 33, '678-901-2345', 'F', 'Lung', 'O+', 'Excellent', NULL);
INSERT INTO Donors VALUES (305, 'Deceased', 'Henry', 60, '789-012-3456', 'M', 'Heart, Kidney', 'AB-', NULL, TO_DATE('2024-02-20', 'YYYY-MM-DD'));
INSERT INTO Donors VALUES (306, 'Living', 'Ivy', 29, '890-123-4567', 'F', 'Kidney', 'B-', 'Good', NULL);
INSERT INTO Donors VALUES (307, 'Deceased', 'Jack', 58, '901-234-5678', 'M', 'Liver, Pancreas', 'A-', NULL, TO_DATE('2024-03-10', 'YYYY-MM-DD'));
INSERT INTO Donors VALUES (308, 'Living', 'Katherine', 40, '012-345-6789', 'F', 'Heart', 'AB+', 'Healthy', NULL);

-- Matching System
INSERT INTO Matching_System VALUES (404, 304, 204, 'Liver');
INSERT INTO Matching_System VALUES (405, 305, 205, 'Heart');
INSERT INTO Matching_System VALUES (406, 306, 206, 'Lung');
INSERT INTO Matching_System VALUES (407, 307, 207, 'Kidney');
INSERT INTO Matching_System VALUES (408, 308, 208, 'Pancreas');

-- Organ Transplants
INSERT INTO Organ_Transplant VALUES (504, 4, 404, TO_DATE('2024-04-05', 'YYYY-MM-DD'), 'Completed');
INSERT INTO Organ_Transplant VALUES (505, 5, 405, TO_DATE('2024-04-12', 'YYYY-MM-DD'), 'Pending');
INSERT INTO Organ_Transplant VALUES (506, 6, 406, TO_DATE('2024-04-20', 'YYYY-MM-DD'), 'Completed');
INSERT INTO Organ_Transplant VALUES (507, 7, 407, TO_DATE('2024-04-25', 'YYYY-MM-DD'), 'Pending');
INSERT INTO Organ_Transplant VALUES (508, 8, 408, TO_DATE('2024-05-01', 'YYYY-MM-DD'), 'Completed');

-- Receives
INSERT INTO Receives VALUES (504, 204);
INSERT INTO Receives VALUES (505, 205);
INSERT INTO Receives VALUES (506, 206);
INSERT INTO Receives VALUES (507, 207);
INSERT INTO Receives VALUES (508, 208);

-- Consents
INSERT INTO Consent_Gives VALUES (304, 'Surgical', TO_DATE('2024-02-10', 'YYYY-MM-DD'), 'Dr. Patel');
INSERT INTO Consent_Gives VALUES (305, 'General', TO_DATE('2024-02-15', 'YYYY-MM-DD'), 'Nurse Lee');
INSERT INTO Consent_Gives VALUES (306, 'Surgical', TO_DATE('2024-03-05', 'YYYY-MM-DD'), 'Dr. Ahmed');
INSERT INTO Consent_Gives VALUES (307, 'General', TO_DATE('2024-03-12', 'YYYY-MM-DD'), 'Dr. Brown');
INSERT INTO Consent_Gives VALUES (308, 'Surgical', TO_DATE('2024-03-18', 'YYYY-MM-DD'), 'Dr. White');

-- Organ Stores
INSERT INTO Organ_Stores VALUES (103, 4, 'Liver', -22.0, TO_DATE('2024-08-01', 'YYYY-MM-DD'), TO_DATE('2024-04-10', 'YYYY-MM-DD'));
INSERT INTO Organ_Stores VALUES (104, 5, 'Heart', -18.0, TO_DATE('2024-07-20', 'YYYY-MM-DD'), TO_DATE('2024-04-12', 'YYYY-MM-DD'));
INSERT INTO Organ_Stores VALUES (105, 6, 'Lung', -30.0, TO_DATE('2024-09-05', 'YYYY-MM-DD'), TO_DATE('2024-04-15', 'YYYY-MM-DD'));
INSERT INTO Organ_Stores VALUES (106, 7, 'Kidney', -24.0, TO_DATE('2024-08-10', 'YYYY-MM-DD'), TO_DATE('2024-04-20', 'YYYY-MM-DD'));
INSERT INTO Organ_Stores VALUES (107, 8, 'Pancreas', -28.0, TO_DATE('2024-07-30', 'YYYY-MM-DD'), TO_DATE('2024-04-25', 'YYYY-MM-DD'));

-- Donations
INSERT INTO Donation VALUES (601, TO_DATE('2024-03-05', 'YYYY-MM-DD'), 304, 4);
INSERT INTO Donation VALUES (602, TO_DATE('2024-03-10', 'YYYY-MM-DD'), 305, 5);
INSERT INTO Donation VALUES (603, TO_DATE('2024-03-15', 'YYYY-MM-DD'), 306, 6);
INSERT INTO Donation VALUES (604, TO_DATE('2024-03-20', 'YYYY-MM-DD'), 307, 4);
INSERT INTO Donation VALUES (605, TO_DATE('2024-03-25', 'YYYY-MM-DD'), 308, 5);
