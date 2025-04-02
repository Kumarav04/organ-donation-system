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