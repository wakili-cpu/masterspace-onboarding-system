import { prisma } from '../index.js';
import bcrypt from 'bcryptjs';

class ERPService {
  async syncEmployees() {
    try {
      console.log('🔄 Starting ERP sync...');
      
      // This is a mock implementation
      // In production, replace with actual ERP API call
      const mockEmployees = [
        { erpId: 'EMP001', name: 'Alice Johnson', email: 'alice@company.com', department: 'Engineering', startDate: '2026-05-01' },
        { erpId: 'EMP002', name: 'Bob Smith', email: 'bob@company.com', department: 'Sales', startDate: '2026-05-15' },
        { erpId: 'EMP003', name: 'Carol Davis', email: 'carol@company.com', department: 'Marketing', startDate: '2026-06-01' }
      ];
      
      let createdCount = 0;
      
      for (const emp of mockEmployees) {
        const existing = await prisma.user.findUnique({ where: { erpId: emp.erpId } });
        
        if (!existing) {
          await prisma.user.create({
            data: {
              erpId: emp.erpId,
              email: emp.email,
              password: await bcrypt.hash(`welcome${emp.erpId.toLowerCase()}`, 10),
              name: emp.name,
              department: emp.department,
              startDate: new Date(emp.startDate),
              role: 'EMPLOYEE'
            }
          });
          createdCount++;
          console.log(`✅ Created user from ERP: ${emp.name}`);
        }
      }
      
      console.log(`✅ ERP sync completed. Created ${createdCount} new users.`);
      return { success: true, synced: createdCount };
    } catch (error) {
      console.error('❌ ERP sync error:', error);
      throw error;
    }
  }
}

export default new ERPService();