const db = require('./db');
const oracledb = require('oracledb');

// Donor

exports.getDonors = async (req, res) => {
  try {
    const result = await db.query(
      `SELECT
         donor_id,
         donor_type,
         name,
         age,
         contact,
         sex,
         organs_donated,
         blood_group,
         health_status,
         TO_CHAR(date_of_passing, 'YYYY-MM-DD') AS date_of_passing
       FROM Donors
       WHERE
         (donor_type = 'Living' AND health_status IS NOT NULL)
         OR
         (donor_type = 'Deceased' AND date_of_passing IS NOT NULL)`
    );

    res.json({
      data: result.rows,
      totalPages: 1
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
};


exports.getDonorById = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query(`SELECT * FROM Donors WHERE donor_id = :id`, { id });

    if (result.rows.length > 0) {
      res.json(result.rows[0]);
    } else {
      res.status(404).json({ success: false, message: 'Donor not found' });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
};

exports.insertDonor = async (req, res) => {
  const {
    donor_id, name, age, contact, sex, organs_donated,
    blood_group, donor_type, health_status, date_of_passing
  } = req.body;

  try {
    await db.query(
      `INSERT INTO Donors
       (donor_id, donor_type, name, age, contact, sex, organs_donated, blood_group, health_status, date_of_passing)
       VALUES (:donor_id, :donor_type, :name, :age, :contact, :sex, :organs_donated, :blood_group, :health_status, TO_DATE(:date_of_passing, 'YYYY-MM-DD'))`,
      {
        donor_id,
        donor_type,
        name,
        age,
        contact,
        sex,
        organs_donated,
        blood_group,
        health_status,
        date_of_passing
      },
      { autoCommit: true }
    );
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.json({ success: false });
  }
};

exports.updateDonor = async (req, res) => {
  const {
    donor_id, name, age, contact, sex, organs_donated,
    blood_group, donor_type, health_status, date_of_passing
  } = req.body;

  try {
    await db.query(
      `MERGE INTO Donors d
       USING DUAL ON (d.donor_id = :donor_id)
       WHEN MATCHED THEN UPDATE SET
         donor_type = :donor_type,
         name = :name,
         age = :age,
         contact = :contact,
         sex = :sex,
         organs_donated = :organs_donated,
         blood_group = :blood_group,
         health_status = :health_status,
         date_of_passing = TO_DATE(:date_of_passing, 'YYYY-MM-DD')
       WHEN NOT MATCHED THEN INSERT
         (donor_id, donor_type, name, age, contact, sex, organs_donated, blood_group, health_status, date_of_passing)
       VALUES
         (:donor_id, :donor_type, :name, :age, :contact, :sex, :organs_donated, :blood_group, :health_status, TO_DATE(:date_of_passing, 'YYYY-MM-DD'))`,
      {
        donor_id,
        donor_type,
        name,
        age,
        contact,
        sex,
        organs_donated,
        blood_group,
        health_status,
        date_of_passing
      },
      { autoCommit: true }
    );

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.json({ success: false });
  }
};

exports.deleteDonor = async (req, res) => {
  const { id } = req.params;
  try {
    await db.query(`DELETE FROM consent_gives WHERE donor_id = :id`, { id }, { autoCommit: true });
    await db.query(`DELETE FROM Donors WHERE donor_id = :id`, { id }, { autoCommit: true });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.json({ success: false });
  }
};

exports.insertConsent = async (req, res) => {
  const { donor_id, type, date: consent_date, provider } = req.body;

  try {
    await db.query(
      `INSERT INTO consent_gives (donor_id, type, consent_date, provider)
       VALUES (:donor_id, :type, TO_DATE(:consent_date, 'YYYY-MM-DD'), :provider)`,
      { donor_id, type, consent_date, provider },
      { autoCommit: true }
    );
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.json({ success: false });
  }
};

exports.getDonorsWithProjection = async (req, res) => {
  const { attributes } = req.body;

  const validAttrs = [
    'donor_id', 'donor_type', 'name', 'age', 'contact',
    'sex', 'organs_donated', 'blood_group',
    'health_status', 'date_of_passing'
  ];

  const selected = attributes.filter(attr => validAttrs.includes(attr));
  if (selected.length === 0) {
    return res.status(400).json({ success: false, message: 'No valid attributes selected' });
  }

  const selectClause = selected.map(attr => {
    return attr === 'date_of_passing'
      ? `TO_CHAR(date_of_passing, 'YYYY-MM-DD') AS date_of_passing`
      : attr;
  }).join(', ');

  try {
    const result = await db.query(`SELECT ${selectClause} FROM Donors`);
    res.json({ data: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
};

exports.getOlderDonorsThanGroupAvg = async (req, res) => {
  try {
    const result = await db.query(`
      WITH group_avg_age AS (
        SELECT blood_group, AVG(age) AS avg_age
        FROM Donors
        GROUP BY blood_group
      )
      SELECT d.blood_group, d.name, d.age
      FROM Donors d
      JOIN group_avg_age g ON d.blood_group = g.blood_group
      WHERE d.age > g.avg_age
      ORDER BY d.blood_group, d.age DESC
    `); // <-- no semicolon at the end

    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error("Grouped donor age query error:", err);
    res.status(500).json({ success: false });
  }
};


// --------------------- RECIPIENT LOGIC ---------------------
exports.getRecipients = async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;

  try {
    const result = await db.query(
      `SELECT * FROM (
         SELECT a.*, ROWNUM rnum FROM (
           SELECT * FROM recipient_pairs_with_donor ORDER BY recipient_id
         ) a WHERE ROWNUM <= :max_row
       ) WHERE rnum > :min_row`,
      { max_row: offset + parseInt(limit), min_row: offset }
    );

    const total = await db.query(`SELECT COUNT(*) AS count FROM recipient_pairs_with_donor`);

    res.json({
      data: result.rows,
      totalPages: Math.ceil(total.rows[0].count / limit)
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
};

exports.getRecipientById = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query(`SELECT * FROM recipient_pairs_with_donor WHERE recipient_id = :id`, { id });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
};

exports.insertRecipient = async (req, res) => {
  const {
    recipient_id, name, age, contact, sex,
    organs_required, blood_group
  } = req.body;

  try {
    const connection = await oracledb.getConnection();
    try {
      await connection.execute(
        `INSERT INTO recipient_pairs_with_donor
         (recipient_id, name, age, contact, sex, organs_required, blood_group)
         VALUES (:recipient_id, :name, :age, :contact, :sex, :organs_required, :blood_group)`,
        { recipient_id, name, age, contact, sex, organs_required, blood_group }
      );
      await connection.commit();
      res.json({ success: true });
    } finally {
      await connection.close();
    }
  } catch (err) {
    console.error(err);
    res.json({ success: false });
  }
};

exports.updateRecipient = async (req, res) => {
  const {
    recipient_id, name, age, contact, sex,
    organs_required, blood_group
  } = req.body;

  try {
    const connection = await oracledb.getConnection();
    try {
      await connection.execute(
        `UPDATE recipient_pairs_with_donor
         SET name = :name, age = :age, contact = :contact, sex = :sex,
             organs_required = :organs_required, blood_group = :blood_group
         WHERE recipient_id = :recipient_id`,
        { name, age, contact, sex, organs_required, blood_group, recipient_id }
      );
      await connection.commit();
      res.json({ success: true });
    } finally {
      await connection.close();
    }
  } catch (err) {
    console.error(err);
    res.json({ success: false });
  }
};

exports.deleteRecipient = async (req, res) => {
  const { id } = req.params;
  try {
    const connection = await oracledb.getConnection();
    try {
      await connection.execute(`DELETE FROM recipient_pairs_with_donor WHERE recipient_id = :id`, { id });
      await connection.commit();
      res.json({ success: true });
    } finally {
      await connection.close();
    }
  } catch (err) {
    console.error(err);
    res.json({ success: false });
  }
};

exports.getRecipientCountByBloodGroup = async (req, res) => {
  try {
    const result = await db.query(`
      SELECT blood_group, COUNT(*) AS total_recipients
      FROM recipient_pairs_with_donor
      GROUP BY blood_group
      ORDER BY blood_group
    `);

    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
};


// --------------------- TRANSPLANT LOGIC ---------------------
exports.getTransplants = async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;

  try {
    const result = await db.query(
      `SELECT * FROM (
         SELECT a.*, ROWNUM rnum FROM (
           SELECT * FROM Organ_Transplant ORDER BY Transplant_ID
         ) a WHERE ROWNUM <= :max_row
       ) WHERE rnum > :min_row`,
      { max_row: offset + parseInt(limit), min_row: offset }
    );

    const total = await db.query(`SELECT COUNT(*) AS count FROM Organ_Transplant`);

    res.json({
      data: result.rows,
      totalPages: Math.ceil(total.rows[0].count / limit)
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
};

//exports.recordTransplant = async (req, res) => {
//  let { transplant_id, match_id, hospital_id, date, status } = req.body;
//
//  if (!transplant_id) {
//    transplant_id = Math.floor(100000 + Math.random() * 900000);
//  }
//
//  try {
//    const connection = await oracledb.getConnection();
//    try {
//      // Check if Match_ID exists
//      const matchCheck = await connection.execute(
//        `SELECT COUNT(*) AS count FROM Matching_System WHERE Match_ID = :match_id`,
//        { match_id }
//      );
//
//      if (matchCheck.rows[0][0] === 0) {
//        return res.status(400).json({ success: false, message: "Match_ID does not exist." });
//      }
//
//      // Insert the transplant record
//      await connection.execute(
//        `INSERT INTO Organ_Transplant
//         (Transplant_ID, Match_ID, Hospital_ID, Transplant_Date, Status)
//         VALUES (:transplant_id, :match_id, :hospital_id, TO_DATE(:transplant_date, 'YYYY-MM-DD'), :status)`,
//        {
//          transplant_id,
//          match_id,
//          hospital_id,
//          transplant_date: date, // Ensure correct binding
//          status
//        }
//      );
//
//      await connection.commit();
//      res.json({ success: true, transplant_id });
//    } finally {
//      await connection.close();
//    }
//  } catch (err) {
//    console.error("Insert Error:", err);
//    res.status(500).json({ success: false, error: err.message });
//  }
//};

exports.recordTransplant = async (req, res) => {
  let { transplant_id, match_id, hospital_id, date, status } = req.body;

  if (!transplant_id) {
    transplant_id = Math.floor(100000 + Math.random() * 900000);
  }

  try {
    const connection = await oracledb.getConnection();
    try {
      await connection.execute(
        `INSERT INTO Organ_Transplant
         (Transplant_ID, Match_ID, Hospital_ID, Transplant_Date, Status)
         VALUES (:transplant_id, :match_id, :hospital_id, TO_DATE(:transplant_date, 'YYYY-MM-DD'), :status)`,
        {
          transplant_id,
          match_id,
          hospital_id,
          transplant_date: date,
          status
        }
      );
      await connection.commit();
      res.json({ success: true, transplant_id });
    } finally {
      await connection.close();
    }
  } catch (err) {
    console.error("Insert Error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.updateTransplant = async (req, res) => {
  const { transplant_id, match_id, hospital_id, date, status } = req.body;

  if (!transplant_id) {
    return res.status(400).json({ success: false, message: "Transplant ID is required." });
  }

  try {
    const connection = await oracledb.getConnection();
    try {
      const result = await connection.execute(
        `UPDATE Organ_Transplant
         SET Match_ID = :match_id, Hospital_ID = :hospital_id,
             Transplant_Date = TO_DATE(:transplant_date, 'YYYY-MM-DD'), Status = :status
         WHERE Transplant_ID = :transplant_id`,
        {
          transplant_id,
          match_id,
          hospital_id,
          transplant_date: date,
          status
        }
      );

      await connection.commit();

      if (result.rowsAffected === 0) {
        return res.status(404).json({ success: false, message: "No transplant found." });
      }

      res.json({ success: true });
    } finally {
      await connection.close();
    }
  } catch (err) {
    console.error("Update Error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.deleteTransplant = async (req, res) => {
  const { id } = req.params;

  try {
    const connection = await oracledb.getConnection();
    try {
      await connection.execute(`DELETE FROM Organ_Transplant WHERE Transplant_ID = :id`, { id });
      await connection.commit();
      res.json({ success: true });
    } finally {
      await connection.close();
    }
  } catch (err) {
    console.error(err);
    res.json({ success: false });
  }
};

exports.getHospitalsWithTransplants = async (req, res) => {
  try {
    const result = await db.query(
      `SELECT Hospital_ID, COUNT(*) AS Transplant_Count
       FROM Organ_Transplant
       GROUP BY Hospital_ID
       HAVING COUNT(*) >= 2`
    );

    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error("Aggregation Error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.searchTransplants = async (req, res) => {
  const { filters } = req.body;

  const validFields = ['hospital_id', 'match_id', 'status', 'transplant_date'];
  const validOperators = ['=', '>', '<'];

  let query = `SELECT * FROM Organ_Transplant`;
  let conditions = '';
  const params = {};

  filters.forEach((f, index) => {
    const paramName = `val${index}`;

    if (!validFields.includes(f.field) || !validOperators.includes(f.operator)) return;

    const condition = `${f.field} ${f.operator} :${paramName}`;
    params[paramName] = f.value;

    if (index === 0) {
      conditions += ` WHERE ${condition}`;
    } else {
      const logical = f.logical === 'OR' ? 'OR' : 'AND';
      conditions += ` ${logical} ${condition}`;
    }
  });

  try {
    const finalQuery = query + conditions;
    const result = await db.query(finalQuery, params);
    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error('Selection query error:', err);
    res.status(500).json({ success: false });
  }
};



// --------------------- BANKS LOGIC ---------------------
exports.getBanks = async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;

  try {
    const result = await db.query(
      `SELECT * FROM (
         SELECT a.*, ROWNUM rnum FROM (
           SELECT BankID AS bank_id, name, location, available_organs
           FROM organ_bank
           ORDER BY BankID
         ) a WHERE ROWNUM <= :max_row
       ) WHERE rnum > :min_row`,
      { max_row: offset + parseInt(limit), min_row: offset }
    );

    const total = await db.query(`SELECT COUNT(*) AS count FROM organ_bank`);

    res.json({
      data: result.rows,
      totalPages: Math.ceil(total.rows[0].count / limit),
    });
  } catch (err) {
    console.error("Error in getBanks:", err);
    res.status(500).json({ success: false });
  }
};

exports.getBanksById = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query(
      `SELECT BankID AS bank_id, name, location, available_organs
       FROM organ_bank
       WHERE BankID = :id`,
      { id }
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error("Error in getBanksById:", err);
    res.status(500).json({ success: false });
  }
};

exports.insertBank = async (req, res) => {
  const { bank_id, name, location, available_organs } = req.body;

  try {
    await db.query(
      `INSERT INTO organ_bank (BankID, name, location, available_organs)
       VALUES (:bank_id, :name, :location, :available_organs)`,
      { bank_id, name, location, available_organs },
      { autoCommit: true }
    );
    res.json({ success: true });
  } catch (err) {
    console.error("Error in insertBank:", err);
    res.json({ success: false });
  }
};

exports.updateBank = async (req, res) => {
  const { bank_id, name, location, available_organs } = req.body;

  try {
    await db.query(
      `UPDATE organ_bank
       SET name = :name, location = :location, available_organs = :available_organs
       WHERE BankID = :bank_id`,
      { name, location, available_organs, bank_id },
      { autoCommit: true }
    );
    res.json({ success: true });
  } catch (err) {
    console.error("Error in updateBank:", err);
    res.json({ success: false });
  }
};

exports.deleteBank = async (req, res) => {
  const { id } = req.params;

  try {
    await db.query(
      `DELETE FROM organ_bank WHERE BankID = :id`,
      { id },
      { autoCommit: true }
    );
    res.json({ success: true });
  } catch (err) {
    console.error("Error in deleteBank:", err);
    res.json({ success: false });
  }
};

exports.getStoredOrgansByBank = async (req, res) => {
  const { id } = req.params;

  try {
    const result = await db.query(
      `SELECT os.Organ_ID AS organ_id,
              os.Organ_Type AS organ_type,
              os.Temperature AS temperature,
              TO_CHAR(os.Storage_Date, 'YYYY-MM-DD') AS storage_date,
              TO_CHAR(os.Expiry_Date, 'YYYY-MM-DD') AS expiry_date
       FROM Organ_Stores os
       WHERE os.Bank_ID = :id`,
      { id }
    );

    res.json({ organs: result.rows });
  } catch (err) {
    console.error("Error in getStoredOrgansByBank:", err);
    res.status(500).json({ success: false });
  }
};

exports.getCompleteOrganBanks = async (req, res) => {
  try {
    const result = await db.query(`
      SELECT DISTINCT os1.Bank_ID
      FROM Organ_Stores os1
      WHERE NOT EXISTS (
        SELECT DISTINCT Organ_Type
        FROM Organ_Stores
        WHERE NOT EXISTS (
          SELECT 1
          FROM Organ_Stores os2
          WHERE os2.Bank_ID = os1.Bank_ID
            AND os2.Organ_Type = Organ_Stores.Organ_Type
        )
      )
    `);

    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error('Division query failed:', err);
    res.status(500).json({ success: false });
  }
};

// --------------------- HOSPITALS LOGIC ---------------------

exports.getHospitals = async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;

  try {
    const result = await db.query(
      `SELECT * FROM (
         SELECT a.*, ROWNUM rnum FROM (
           SELECT * FROM Hospital ORDER BY Hospital_ID
         ) a WHERE ROWNUM <= :max_row
       ) WHERE rnum > :min_row`,
      { max_row: offset + parseInt(limit), min_row: offset }
    );

    const total = await db.query(`SELECT COUNT(*) AS count FROM Hospital`);

    res.json({
      data: result.rows,
      totalPages: Math.ceil(total.rows[0].count / limit)
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
};

exports.getHospitalsById = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query(`SELECT * FROM Hospital WHERE Hospital_ID = :id`, { id });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
};

exports.updateHospital = async (req, res) => {
  const { hospital_id, name, location, capacity } = req.body;

  try {
    await db.query(
      `UPDATE Hospital
       SET name = :name, location = :location, capacity = :capacity
       WHERE Hospital_ID = :hospital_id`,
      { name, location, capacity, hospital_id },
      { autoCommit: true }
    );
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.json({ success: false });
  }
};

exports.insertHospital = async (req, res) => {
  const { hospital_id, name, location, capacity } = req.body;

  try {
    await db.query(
      `INSERT INTO Hospital
       (Hospital_ID, name, location, capacity)
       VALUES (:hospital_id, :name, :location, :capacity)`,
      { hospital_id, name, location, capacity },
      { autoCommit: true }
    );
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.json({ success: false });
  }
};

exports.recordDonation = async (req, res) => {
  let { donation_id, donation_date, donor_id, hospital_id } = req.body;

  if (!donation_id) {
    donation_id = Math.floor(100000 + Math.random() * 900000);
  }

  try {
    await db.query(
      `INSERT INTO Donation
       (donation_id, donation_date, donor_id, hospital_id)
       VALUES (:donation_id, TO_DATE(:donation_date, 'YYYY-MM-DD'), :donor_id, :hospital_id)`,
      { donation_id, donation_date, donor_id, hospital_id },
      { autoCommit: true }
    );
    res.json({ success: true, donation_id });
  } catch (err) {
    console.error("Insert Error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.deleteHospital = async (req, res) => {
  const { id } = req.params;
  try {
    await db.query(
      `DELETE FROM Hospital WHERE Hospital_ID = :id`,
      { id },
      { autoCommit: true }
    );
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.json({ success: false });
  }
};

exports.getDonations = async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;

  try {
    const result = await db.query(
      `SELECT * FROM (
         SELECT a.*, ROWNUM rnum FROM (
           SELECT * FROM Donation ORDER BY Donation_ID
         ) a WHERE ROWNUM <= :max_row
       ) WHERE rnum > :min_row`,
      { max_row: offset + parseInt(limit), min_row: offset }
    );

    const total = await db.query(`SELECT COUNT(*) AS count FROM Donation`);

    res.json({
      data: result.rows,
      totalPages: Math.ceil(total.rows[0].count / limit)
    });
  } catch (err) {
    console.error("Fetch Donations Error:", err);
    res.status(500).json({ success: false });
  }
};




// --------------------- ORGANS LOGIC ---------------------
exports.getOrgans = async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;

  try {
    const result = await db.query(
      `SELECT * FROM (
         SELECT a.*, ROWNUM rnum FROM (
           SELECT Organ_ID, Organ_Type, Bank_ID, Temperature,
                  TO_CHAR(Storage_Date, 'YYYY-MM-DD') AS Storage_Date,
                  TO_CHAR(Expiry_Date, 'YYYY-MM-DD') AS Expiry_Date
           FROM Organ_Stores ORDER BY Organ_ID
         ) a WHERE ROWNUM <= :max_row
       ) WHERE rnum > :min_row`,
      { max_row: offset + parseInt(limit), min_row: offset }
    );

    const countResult = await db.query(`SELECT COUNT(*) AS count FROM Organ_Stores`);
    const totalCount = countResult.rows[0].count;

    res.json({
      data: result.rows,
      totalPages: Math.ceil(totalCount / limit)
    });
  } catch (err) {
    console.error("Error fetching organs:", err);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

exports.getOrganById = async (req, res) => {
  const { bankId, organId } = req.params;

  try {
    const result = await db.query(
      `SELECT Organ_ID, Organ_Type, Bank_ID, Temperature,
              TO_CHAR(Storage_Date, 'YYYY-MM-DD') AS Storage_Date,
              TO_CHAR(Expiry_Date, 'YYYY-MM-DD') AS Expiry_Date
       FROM Organ_Stores WHERE Organ_ID = :organId AND Bank_ID = :bankId`,
      { organId, bankId }
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: "Organ not found." });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error("Error fetching organ:", err);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

exports.insertOrgan = async (req, res) => {
  const { organ_type, bank_id, temperature, storage_date, expiry_date } = req.body;

  try {
    const newOrganIdResult = await db.query(
      `SELECT NVL(MAX(Organ_ID), 300) + 1 AS NewID FROM Organ_Stores`
    );
    const organ_id = newOrganIdResult.rows[0].newid;

    await db.query(
      `INSERT INTO Organ_Stores (Organ_ID, Organ_Type, Bank_ID, Temperature, Storage_Date, Expiry_Date)
       VALUES (:organ_id, :organ_type, :bank_id, :temperature, TO_DATE(:storage_date, 'YYYY-MM-DD'), TO_DATE(:expiry_date, 'YYYY-MM-DD'))`,
      { organ_id, organ_type, bank_id, temperature, storage_date, expiry_date },
      { autoCommit: true }
    );

    res.json({ success: true, message: "Organ inserted!" });
  } catch (err) {
    console.error("Error inserting organ:", err);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

exports.updateOrgan = async (req, res) => {
  const { organ_id, organ_type, bank_id, temperature, storage_date, expiry_date } = req.body;

  try {
    const check = await db.query(
      `SELECT 1 FROM Organ_Stores WHERE Organ_ID = :organ_id AND Bank_ID = :bank_id`,
      { organ_id, bank_id }
    );

    if (check.rows.length === 0) {
      return res.status(404).json({ success: false, message: "Organ not found." });
    }

    await db.query(
      `UPDATE Organ_Stores
       SET Organ_Type = :organ_type,
           Temperature = :temperature,
           Storage_Date = TO_DATE(:storage_date, 'YYYY-MM-DD'),
           Expiry_Date = TO_DATE(:expiry_date, 'YYYY-MM-DD')
       WHERE Organ_ID = :organ_id AND Bank_ID = :bank_id`,
      { organ_id, organ_type, bank_id, temperature, storage_date, expiry_date },
      { autoCommit: true }
    );

    res.json({ success: true, message: "Organ updated!" });
  } catch (err) {
    console.error("Error updating organ:", err);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

exports.deleteOrgan = async (req, res) => {
  const { bankId, organId } = req.params;

  try {
    const result = await db.query(
      `DELETE FROM Organ_Stores WHERE Organ_ID = :organId AND Bank_ID = :bankId`,
      { organId, bankId },
      { autoCommit: true }
    );

    if (result.rowsAffected && result.rowsAffected > 0) {
      res.json({ success: true, message: "Organ deleted." });
    } else {
      res.status(404).json({ success: false, message: "Organ not found." });
    }
  } catch (err) {
    console.error("Error deleting organ:", err);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

// --------------------- RECEIVES LOGIC ---------------------
exports.getReceives = async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;

  try {
    const result = await db.query(
      `SELECT * FROM (
         SELECT a.*, ROWNUM rnum FROM (
           SELECT * FROM Receives ORDER BY Transplant_ID, Recipient_ID
         ) a WHERE ROWNUM <= :max_row
       ) WHERE rnum > :min_row`,
      { max_row: offset + parseInt(limit), min_row: offset }
    );

    const total = await db.query(`SELECT COUNT(*) AS count FROM Receives`);

    res.json({
      data: result.rows,
      totalPages: Math.ceil(total.rows[0].count / limit)
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
}

exports.updateReceive = async (req, res) => {
  const {
    transplant_id, recipient_id, original_transplant_id, original_recipient_id
  } = req.body;

  try {
    const connection = await oracledb.getConnection();
    try {
      await connection.execute(
        `UPDATE Receives
         SET Transplant_ID = :transplant_id, Recipient_ID = :recipient_id
         WHERE Transplant_ID = :original_transplant_id AND Recipient_ID = :original_recipient_id`,
        { transplant_id, recipient_id, original_transplant_id, original_recipient_id }
      );
      await connection.commit();
      res.json({ success: true });
    } finally {
      await connection.close();
    }
  } catch (err) {
    console.error(err);
    res.json({ success: false });
  }
};

exports.linkRecipient = async (req, res) => {
  const {
    transplant_id, recipient_id
  } = req.body;

  try {
    const connection = await oracledb.getConnection();
    try {
      await connection.execute(
        `INSERT INTO Receives
         (Transplant_ID, Recipient_ID)
         VALUES (:transplant_id, :recipient_id)`,
        { transplant_id, recipient_id }
      );
      await connection.commit();
      res.json({ success: true });
    } finally {
      await connection.close();
    }
  } catch (err) {
    console.error(err);
    res.json({ success: false });
  }
};

exports.deleteReceive = async (req, res) => {
  const { transplantId, recipientId } = req.params;
  try {
    const connection = await oracledb.getConnection();
    try {
      await connection.execute(`DELETE FROM Receives WHERE transplant_id = :transplantId AND recipient_id = :recipientId`, { transplantId, recipientId });
      await connection.commit();
      res.json({ success: true });
    } finally {
      await connection.close();
    }
  } catch (err) {
    console.error(err);
    res.json({ success: false });
  }
};

//----------MATCHING SYSTEM LOGIC-----------------

exports.getMatches = async (req, res) => {
  try {
    const matchResults = await db.query(`
      SELECT
        d.donor_id,
        r.recipient_id,
        r.organs_required AS organ_type,
        d.blood_group
      FROM Donors d
      JOIN Recipient_Pairs_With_Donor r
        ON d.blood_group = r.blood_group
       AND LOWER(d.organs_donated) LIKE '%' || LOWER(r.organs_required) || '%'
    `);

    const matches = matchResults.rows;

    let match_id = 1;

    for (const match of matches) {
      const { donor_id, recipient_id, organ_type } = match;

      const exists = await db.query(
        `SELECT 1 FROM Matching_System
         WHERE donor_id = :donor_id AND recipient_id = :recipient_id AND organ_type = :organ_type`,
        { donor_id, recipient_id, organ_type }
      );

      if (exists.rows.length === 0) {
        const idResult = await db.query(`SELECT COALESCE(MAX(match_id), 0) + 1 AS next_id FROM Matching_System`);
        match_id = idResult.rows[0].next_id;

        await db.query(
          `INSERT INTO Matching_System (Match_ID, Donor_ID, Recipient_ID, Organ_Type)
           VALUES (:match_id, :donor_id, :recipient_id, :organ_type)`,
          { match_id, donor_id, recipient_id, organ_type },
          { autoCommit: true }
        );
      }
    }

    const finalResult = await db.query(`
      SELECT
        m.match_id,
        m.donor_id,
        d.name AS donor_name,
        m.recipient_id,
        r.name AS recipient_name,
        m.organ_type,
        d.blood_group
      FROM Matching_System m
      JOIN Donors d ON m.donor_id = d.donor_id
      JOIN Recipient_Pairs_With_Donor r ON m.recipient_id = r.recipient_id
      ORDER BY m.match_id
    `);

    res.json({ data: finalResult.rows });
  } catch (err) {
    console.error('Error generating and saving matches:', err);
    res.status(500).json({ success: false });
  }
};







