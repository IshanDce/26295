





const { pool } = require('../src/config/database');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

async function seedDatabase() {
  console.log(`

   Database Seeding Starting...                
   Environment: ${process.env.NODE_ENV || 'development'}                    

  `);

  try {
    
    console.log('  Clearing existing notifications...');
    await pool.query('DELETE FROM notifications');
    console.log(' Cleared\n');

    
    const notifications = [];
    const studentIds = [1, 2, 3, 4, 5]; 
    const types = ['Placement', 'Event', 'Result'];
    const messages = {
      'Placement': {
        titles: [
          'Amazon Placement Drive',
          'Google Internship Opportunity',
          'Goldman Sachs Recruitment',
        ],
        messages: [
          'Amazon is recruiting for software engineer positions. Registration opens tomorrow!',
          'Google is hosting an internship drive. Apply now with your resume.',
          'Goldman Sachs is recruiting for summer internship. Attend the info session on Friday.',
        ],
      },
      'Event': {
        titles: [
          'Coding Workshop',
          'Seminar: System Design',
          'Networking Event',
        ],
        messages: [
          'Join our coding workshop on DSA. Date: Next Monday, 2 PM',
          'Seminar on Advanced System Design by industry experts. Register now!',
          'Networking event with tech professionals. Free pizza and drinks!',
        ],
      },
      'Result': {
        titles: [
          'Exam Result Published',
          'Assignment Grade Released',
          'Quiz Results Available',
        ],
        messages: [
          'Your exam results for Data Structures are now available.',
          'Your assignment has been graded. Score: 85/100',
          'Your quiz results for DBMS are published.',
        ],
      },
    };

    
    console.log(' Generating sample notifications...');
    for (const studentId of studentIds) {
      for (const type of types) {
        const messageSet = messages[type];
        const titleIndex = Math.floor(Math.random() * messageSet.titles.length);

        for (let i = 0; i < 3; i++) {
          notifications.push({
            id: uuidv4(),
            student_id: studentId,
            type,
            title: messageSet.titles[titleIndex],
            message: messageSet.messages[titleIndex],
            is_read: Math.random() > 0.7, 
            created_at: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000), 
            metadata: {
              sender: 'admin',
              priority: type === 'Placement' ? 'high' : 'normal',
            },
          });
        }
      }
    }

    console.log(` Generated ${notifications.length} notifications\n`);

    
    console.log(' Inserting notifications...');
    let inserted = 0;
    for (const notif of notifications) {
      await pool.query(
        `INSERT INTO notifications 
         (id, student_id, type, title, message, is_read, created_at, metadata)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          notif.id,
          notif.student_id,
          notif.type,
          notif.title,
          notif.message,
          notif.is_read,
          notif.created_at,
          JSON.stringify(notif.metadata),
        ]
      );
      inserted++;
      
      if (inserted % 10 === 0) {
        process.stdout.write(`\r   Inserted: ${inserted}/${notifications.length}`);
      }
    }
    console.log(`\r    Inserted: ${inserted}/${notifications.length}\n`);

    
    console.log(' Database Statistics:');
    const stats = await pool.query(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN is_read = false THEN 1 ELSE 0 END) as unread,
        COUNT(DISTINCT student_id) as unique_students,
        type
      FROM notifications
      GROUP BY type
      ORDER BY type
    `);

    console.log('   By Type:');
    let grandTotal = 0;
    let grandUnread = 0;
    stats.rows.forEach(row => {
      console.log(`   - ${row.type}: ${row.total} total, ${row.unread} unread`);
      grandTotal += parseInt(row.total);
      grandUnread += parseInt(row.unread);
    });

    const totalStats = await pool.query('SELECT COUNT(*) as total FROM notifications');
    console.log(`\n   Overall: ${totalStats.rows[0].total} notifications`);
    console.log(`   Unread: ${grandUnread} (${Math.round(grandUnread / grandTotal * 100)}%)`);
    console.log(`   Unique Students: ${stats.rows[0]?.unique_students || 0}`);

    console.log(`

    Seeding Complete!                        
   Notifications: ${notifications.length}                             

    `);

  } catch (error) {
    console.error(`
 Seeding Failed!
   Error: ${error.message}
   ${error.detail ? `Detail: ${error.detail}` : ''}
    `);
    process.exit(1);
  } finally {
    
    await pool.end();
    process.exit(0);
  }
}


seedDatabase();
