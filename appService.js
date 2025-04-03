const db = require('./db'); // Oracle DB wrapper
const oracledb = require('oracledb');

exports.getDonors = async (req, res) => {
  try {
    const livingResult = await db.query(`
      SELECT
        donor_id AS donor_id,
        name AS name,
        age AS age,
        contact AS contact,
        sex AS sex,
        organs_donated AS organs_donated,
        blood_group AS blood_group,
        'living' AS donor_type
      FROM living
    `);

    const deceasedResult = await db.query(`
      SELECT
        donor_id AS donor_id,
        name AS name,
        age AS age,
        contact AS contact,
        sex AS sex,
        organs_donated AS organs_donated,
        blood_group AS blood_group,
        'deceased' AS donor_type
      FROM deceased
    `);

    const allDonors = [...livingResult.rows, ...deceasedResult.rows];

    res.json({
      data: allDonors,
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
    const living = await db.query(`SELECT * FROM living WHERE donor_id = :id`, { id });
    if (living.rows.length > 0) {
      res.json({ ...living.rows[0], donor_type: 'living' });
      return;
    }

    const deceased = await db.query(`SELECT * FROM deceased WHERE donor_id = :id`, { id });
    if (deceased.rows.length > 0) {
      res.json({ ...deceased.rows[0], donor_type: 'deceased' });
      return;
    }

    res.status(404).json({ success: false, message: 'Donor not found' });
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
    await oracledb.getConnection(async (err, connection) => {
      if (err) throw err;

      try {
        if (donor_type === 'living') {
          await connection.execute(
            `INSERT INTO living
             (donor_id, name, age, contact, sex, organs_donated, blood_group, health_status)
             VALUES (:donor_id, :name, :age, :contact, :sex, :organs_donated, :blood_group, :health_status)`,
            { donor_id, name, age, contact, sex, organs_donated, blood_group, health_status }
          );
        } else if (donor_type === 'deceased') {
          await connection.execute(
            `INSERT INTO deceased
             (donor_id, name, age, contact, sex, organs_donated, blood_group, date_of_passing)
             VALUES (:donor_id, :name, :age, :contact, :sex, :organs_donated, :blood_group, :date_of_passing)`,
            { donor_id, name, age, contact, sex, organs_donated, blood_group, date_of_passing: date_of_passing ? new Date(date_of_passing) : null }
          );
        }
        await connection.commit();
        res.json({ success: true });
      } catch (innerErr) {
        console.error(innerErr);
        res.json({ success: false });
      } finally {
        await connection.close();
      }
    });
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
    await oracledb.getConnection(async (err, connection) => {
      if (err) throw err;

      try {
        if (donor_type === 'living') {
          await connection.execute(`DELETE FROM deceased WHERE donor_id = :donor_id`, { donor_id });
          await connection.execute(
            `MERGE INTO living l
             USING DUAL ON (l.donor_id = :donor_id)
             WHEN MATCHED THEN UPDATE SET name = :name, age = :age, contact = :contact, sex = :sex,
               organs_donated = :organs_donated, blood_group = :blood_group, health_status = :health_status
             WHEN NOT MATCHED THEN INSERT (donor_id, name, age, contact, sex, organs_donated, blood_group, health_status)
             VALUES (:donor_id, :name, :age, :contact, :sex, :organs_donated, :blood_group, :health_status)`,
            { donor_id, name, age, contact, sex, organs_donated, blood_group, health_status }
          );
        } else if (donor_type === 'deceased') {
          await connection.execute(`DELETE FROM living WHERE donor_id = :donor_id`, { donor_id });
          await connection.execute(
            `MERGE INTO deceased d
             USING DUAL ON (d.donor_id = :donor_id)
             WHEN MATCHED THEN UPDATE SET name = :name, age = :age, contact = :contact, sex = :sex,
               organs_donated = :organs_donated, blood_group = :blood_group, date_of_passing = :date_of_passing
             WHEN NOT MATCHED THEN INSERT (donor_id, name, age, contact, sex, organs_donated, blood_group, date_of_passing)
             VALUES (:donor_id, :name, :age, :contact, :sex, :organs_donated, :blood_group, :date_of_passing)`,
            { donor_id, name, age, contact, sex, organs_donated, blood_group, date_of_passing }
          );
        }
        await connection.commit();
        res.json({ success: true });
      } catch (innerErr) {
        console.error(innerErr);
        res.json({ success: false });
      } finally {
        await connection.close();
      }
    });
  } catch (err) {
    console.error(err);
    res.json({ success: false });
  }
};

exports.deleteDonor = async (req, res) => {
  const { id } = req.params;
  try {
    await oracledb.getConnection(async (err, connection) => {
      if (err) throw err;

      try {
        await connection.execute(`DELETE FROM consent_gives WHERE donor_id = :id`, { id });
        await connection.execute(`DELETE FROM living WHERE donor_id = :id`, { id });
        await connection.execute(`DELETE FROM deceased WHERE donor_id = :id`, { id });
        await connection.commit();
        res.json({ success: true });
      } catch (innerErr) {
        console.error(innerErr);
        res.json({ success: false });
      } finally {
        await connection.close();
      }
    });
  } catch (err) {
    console.error(err);
    res.json({ success: false });
  }
};

exports.insertConsent = async (req, res) => {
  const { donor_id, type, date: consent_date, provider } = req.body;
  try {
    await oracledb.getConnection(async (err, connection) => {
      if (err) throw err;

      try {
        const jsConsentDate = consent_date ? new Date(consent_date) : null;

        await connection.execute(
          `INSERT INTO consent_gives (donor_id, type, consent_date, provider)
           VALUES (:donor_id, :type, :consent_date, :provider)`,
          { donor_id, type, consent_date: jsConsentDate, provider }
        );

        await connection.commit();
        res.json({ success: true });
      } catch (innerErr) {
        console.error(innerErr);
        res.json({ success: false });
      } finally {
        await connection.close();
      }
    });
  } catch (err) {
    console.error(err);
    res.json({ success: false });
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

  const match_id = Math.floor(100000 + Math.random() * 900000); // simple random match id

  try {
    const connection = await oracledb.getConnection();
    try {
      await connection.execute(
        `INSERT INTO recipient_pairs_with_donor
         (recipient_id, match_id, name, age, contact, sex, organs_required, blood_group)
         VALUES (:recipient_id, :match_id, :name, :age, :contact, :sex, :organs_required, :blood_group)`,
        { recipient_id, match_id, name, age, contact, sex, organs_required, blood_group }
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
          transplant_date: date, // fix binding key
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
          transplant_date: date, // fix binding key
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
           SELECT * FROM Organ_Stores ORDER BY Bank_ID, Organ_ID
         ) a WHERE ROWNUM <= :max_row
       ) WHERE rnum > :min_row`,
      { max_row: offset + parseInt(limit), min_row: offset }
    );

    const total = await db.query(`SELECT COUNT(*) AS count FROM Organ_Stores`);

    res.json({
      data: result.rows,
      totalPages: Math.ceil(total.rows[0].count / limit)
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
}

exports.getOrgansById = async (req, res) => {
  const { bankId, organId } = req.params;
  try {
    const result = await db.query(`SELECT * FROM Organ_Stores WHERE Bank_ID = :bankId AND Organ_ID = :organId`,
      { bankId, organId }
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
};

exports.updateOrgan = async (req, res) => {
  const {
    organ_id,
    organ_type,
    bank_id,
    temperature,
    storage_date,
    expiry_date
  } = req.body;

  try {
    const connection = await oracledb.getConnection();
    try {
      await connection.execute(
        `UPDATE Organ_Stores
         SET organ_type = :organ_type, temperature = :temperature, storage_date = :storage_date, expiry_date = :expiry_date
         WHERE organ_id = :organ_id AND bank_id = :bank_id`,
        {
          organ_type,
          temperature,
          storage_date,
          expiry_date,
          organ_id,
          bank_id,
        }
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

exports.insertOrgan = async (req, res) => {
  const {
    organ_id,
    organ_type,
    bank_id,
    temperature,
    storage_date,
    expiry_date
  } = req.body;

  const match_id = Math.floor(100000 + Math.random() * 900000); // simple random match id

  try {
    const connection = await oracledb.getConnection();
    try {
      await connection.execute(
        `INSERT INTO Organ_Stores
         (organ_id, bank_id, organ_type, temperature, storage_date, expiry_date)
         VALUES (:organ_id, :bank_id, :organ_type, :temperature, :storage_date, :expiry_date)`,
        {
          organ_id,
          bank_id,
          organ_type,
          temperature,
          storage_date,
          expiry_date
        }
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

exports.deleteOrgan = async (req, res) => {
  const { bankId, organId } = req.params;
  try {
    const connection = await oracledb.getConnection();
    try {
      await connection.execute(`DELETE FROM Organ_Stores WHERE Bank_ID = :bankId AND Organ_ID = :organId`, { bankId, organId });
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
  const { page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;

  try {
    const result = await db.query(
      `SELECT * FROM (
         SELECT a.*, ROWNUM rnum FROM (
           SELECT Match_ID AS match_id,
                  Donor_ID AS donor_id,
                  Recipient_ID AS recipient_id,
                  Organ_Type AS organ_type
           FROM Matching_System
           ORDER BY Match_ID
         ) a WHERE ROWNUM <= :max_row
       ) WHERE rnum > :min_row`,
      { max_row: offset + parseInt(limit), min_row: offset }
    );

    const total = await db.query(`SELECT COUNT(*) AS count FROM Matching_System`);
    const totalCount = total.rows[0] ? total.rows[0].COUNT : 0;

    res.json({
      data: result.rows,
      totalPages: Math.ceil(totalCount / limit),
    });
  } catch (err) {
    console.error("Error in getMatches:", err);
    res.status(500).json({ success: false });
  }
};

exports.getMatchById = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query(
      `SELECT * FROM Matching_System WHERE Match_ID = :id`,
      { id: Number(id) }
    );

    if (result.rows.length > 0) {
      res.json(result.rows[0]);
    } else {
      res.status(404).json({ success: false, message: "Match not found" });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
};


exports.insertMatch = async (req, res) => {
  const { match_id, donor_id, recipient_id, organ_type } = req.body;

  try {
    await db.query(
      `INSERT INTO Matching_System (Match_ID, Donor_ID, Recipient_ID, Organ_Type)
       VALUES (:match_id, :donor_id, :recipient_id, :organ_type)`,
      { match_id, donor_id, recipient_id, organ_type }
    );

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
};

exports.updateMatch = async (req, res) => {
  const { match_id, donor_id, recipient_id, organ_type } = req.body;

  try {
    await db.query(
      `UPDATE Matching_System
       SET Donor_ID = :donor_id, Recipient_ID = :recipient_id, Organ_Type = :organ_type
       WHERE Match_ID = :match_id`,
      { match_id, donor_id, recipient_id, organ_type }
    );

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
};

exports.deleteMatch = async (req, res) => {
  let { id } = req.params;

  id = parseInt(id, 10);

  if (isNaN(id)) {
    return res.status(400).json({ success: false, message: "Invalid match ID" });
  }

  try {
    await db.query(
      `DELETE FROM Matching_System WHERE Match_ID = :id`,
      { id },
      { autoCommit: true }
    );

    res.json({ success: true });
  } catch (err) {
    console.error("Error in deleteMatch:", err);
    res.status(500).json({ success: false });
  }
};


exports.generateMatches = async (req, res) => {
  try {
    // Example matching logic: Identify donors and recipients for matching
    const result = await db.query(`
      INSERT INTO Matching_System (Match_ID, Donor_ID, Recipient_ID, Organ_Type)
      SELECT MATCHING_SEQ.NEXTVAL, d.Donor_ID, r.Recipient_ID, d.Organ_Type
      FROM Donor_Pairs_With_Recipient d
      JOIN Recipient_Pairs_With_Donor r
      ON d.Organ_Type = r.Organ_Type
      WHERE NOT EXISTS (
        SELECT 1 FROM Matching_System m
        WHERE m.Donor_ID = d.Donor_ID AND m.Recipient_ID = r.Recipient_ID
      )
    `);

    if (result.rowsAffected > 0) {
      res.json({ success: true, message: "Matching process completed!" });
    } else {
      res.json({ success: false, message: "No new matches found." });
    }
  } catch (err) {
    console.error("Error generating matches:", err);
    res.status(500).json({ success: false, message: "Server error during matching." });
  }
};

//--------Matching Organ Info Logic----------------

exports.getMatchOrganInfo = async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;

  try {
    const result = await db.query(
      `SELECT Match_ID, Organ_ID, Bank_ID, Compatibility FROM (
         SELECT a.*, ROWNUM rnum FROM (
           SELECT * FROM Match_Organ_Info ORDER BY Match_ID
         ) a WHERE ROWNUM <= :max_row
       ) WHERE rnum > :min_row`,
      { max_row: offset + parseInt(limit), min_row: offset }
    );

    const total = await db.query(`SELECT COUNT(*) AS count FROM Match_Organ_Info`);
    const totalCount = total.rows.length > 0 ? total.rows[0].COUNT : 0;

    res.json({
      data: result.rows,
      totalPages: Math.ceil(totalCount / limit),
    });
  } catch (err) {
    console.error("❌ Error fetching match-organ-info:", err);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

// 🟢 Fetch match-organ-info by ID
exports.getMatchOrganInfoById = async (req, res) => {
  const { matchId } = req.params;

  try {
    const result = await db.query(
      `SELECT * FROM Match_Organ_Info WHERE Match_ID = :matchId`,
      { matchId }
    );

    if (result.rows.length > 0) {
      res.json(result.rows[0]);
    } else {
      res.status(404).json({ success: false, message: "Match ID not found." });
    }
  } catch (err) {
    console.error("❌ Error fetching match-organ-info by ID:", err);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

// 🟢 Assign organ to match
exports.assignOrgan = async (req, res) => {
  const { match_id, organ_id, bank_id, compatibility } = req.body;

  try {
    // 🔎 Check if Match_ID exists
    const matchCheck = await db.query(
      `SELECT 1 FROM Matching_System WHERE Match_ID = :match_id`,
      { match_id }
    );
    if (matchCheck.rows.length === 0) {
      return res.status(400).json({ success: false, message: "❌ Match ID does not exist." });
    }

    // 🔎 Check if Bank_ID exists
    const bankCheck = await db.query(
      `SELECT 1 FROM Organ_Bank WHERE BankID = :bank_id`,
      { bank_id }
    );
    if (bankCheck.rows.length === 0) {
      return res.status(400).json({ success: false, message: "❌ Bank ID does not exist." });
    }

    // ✅ Insert new organ match
    await db.query(
      `INSERT INTO Match_Organ_Info (Match_ID, Organ_ID, Bank_ID, Compatibility)
       VALUES (:match_id, :organ_id, :bank_id, :compatibility)`,
      { match_id, organ_id, bank_id, compatibility }
    );

    res.json({ success: true, message: "✅ Organ assigned successfully!" });
  } catch (err) {
    console.error("❌ Error assigning organ:", err);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

// 🟢 Update existing organ match
exports.updateMatchOrgan = async (req, res) => {
  const { match_id, organ_id, bank_id, compatibility } = req.body;

  try {
    // 🔎 Check if Match_ID exists
    const checkMatch = await db.query(
      `SELECT 1 FROM Match_Organ_Info WHERE Match_ID = :match_id`,
      { match_id }
    );

    if (checkMatch.rows.length === 0) {
      return res.status(404).json({ success: false, message: "❌ Match ID not found." });
    }

    // ✅ Perform update
    const updateResult = await db.query(
      `UPDATE Match_Organ_Info
       SET Organ_ID = :organ_id, Bank_ID = :bank_id, Compatibility = :compatibility
       WHERE Match_ID = :match_id`,
      { match_id, organ_id, bank_id, compatibility }
    );

    // 🔎 Verify if any rows were actually updated
    if (updateResult.rowsAffected && updateResult.rowsAffected === 0) {
      return res.status(400).json({ success: false, message: "❌ No update performed." });
    }

    res.json({ success: true, message: "✅ Organ assignment updated!" });
  } catch (err) {
    console.error("❌ Error updating match-organ-info:", err);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

// 🟢 Delete organ match by ID
exports.deleteMatchOrgan = async (req, res) => {
  const { matchId } = req.params;

  try {
    const result = await db.query(
      `DELETE FROM Match_Organ_Info WHERE Match_ID = :matchId`,
      { matchId }
    );

    if (result.rowsAffected && result.rowsAffected > 0) {
      res.json({ success: true, message: "✅ Organ assignment deleted!" });
    } else {
      res.status(404).json({ success: false, message: "❌ Match ID not found." });
    }
  } catch (err) {
    console.error("❌ Error deleting match-organ-info:", err);
    res.status(500).json({ success: false, message: "Server error." });
  }
};



