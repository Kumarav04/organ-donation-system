const oracledb = require('oracledb');
oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;
const loadEnvFile = require('./utils/envUtil');

const envVariables = loadEnvFile('./.env');

const dbConfig = {
  user: envVariables.ORACLE_USER,
  password: envVariables.ORACLE_PASS,
  connectString: `${envVariables.ORACLE_HOST}:${envVariables.ORACLE_PORT}/${envVariables.ORACLE_DBNAME}`,
  poolMin: 1,
  poolMax: 3,
  poolIncrement: 1,
  poolTimeout: 60
};

let pool;

async function init() {
  if (!pool) {
    pool = await oracledb.createPool(dbConfig);
  }
}

function toLowerKeys(row) {
  return Object.fromEntries(Object.entries(row).map(([k, v]) => [k.toLowerCase(), v]));
}

async function query(sql, binds = [], options = {}) {
  let connection;
  try {
    await init();
    connection = await pool.getConnection();
    const result = await connection.execute(sql, binds, { ...options, outFormat: oracledb.OUT_FORMAT_OBJECT });

    if (Array.isArray(result.rows)) {
      result.rows = result.rows.map(toLowerKeys); // ✅ convert all keys to lowercase
    }

    return result;
  } finally {
    if (connection) await connection.close();
  }
}


module.exports = { query };
