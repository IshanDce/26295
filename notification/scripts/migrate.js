





const fs = require('fs');
const path = require('path');
const { pool, testConnection } = require('../src/config/database');
require('dotenv').config();

async function runMigration() {
  console.log(`

   Database Migration Starting...              
   Environment: ${process.env.NODE_ENV || 'development'}                    

  `);

  try {
    
    console.log(' Testing database connection...');
    await testConnection();
    console.log(' Database connection successful\n');

    
    console.log(' Reading schema.sql...');
    const schemaPath = path.join(__dirname, '../schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    console.log(' Schema file loaded\n');

    
    
    const statements = schema
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));

    console.log(` Found ${statements.length} SQL statements\n`);

    
    console.log('  Executing SQL statements...\n');
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      
      
      const preview = statement.substring(0, 80).replace(/\n/g, ' ');
      console.log(`   [${i + 1}/${statements.length}] ${preview}...`);

      try {
        await pool.query(statement);
        console.log(`    Executed\n`);
      } catch (error) {
        
        
        if (error.message.includes('already exists')) {
          console.log(`     ${error.message}\n`);
        } else {
          throw error;
        }
      }
    }

    
    console.log(' Verifying tables...');
    const result = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name
    `);

    console.log(` Found ${result.rows.length} table(s):`);
    result.rows.forEach(row => {
      console.log(`   - ${row.table_name}`);
    });

    
    console.log('\n Verifying indexes...');
    const indexResult = await pool.query(`
      SELECT indexname 
      FROM pg_indexes 
      WHERE schemaname = 'public'
      ORDER BY indexname
    `);

    console.log(` Found ${indexResult.rows.length} index(es):`);
    indexResult.rows.forEach(row => {
      console.log(`   - ${row.indexname}`);
    });

    console.log(`

    Migration Complete!                      
   Tables: ${result.rows.length}                                  
   Indexes: ${indexResult.rows.length}                                  

    `);

  } catch (error) {
    console.error(`
 Migration Failed!
   Error: ${error.message}
   ${error.detail ? `Detail: ${error.detail}` : ''}
    `);
    process.exit(1);
  } finally {
    
    await pool.end();
    process.exit(0);
  }
}


runMigration();
