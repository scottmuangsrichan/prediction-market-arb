const fs = require('fs');
const path = require('path');

/**
 * ORCHESTRATOR - Multi-Agent Management System
 * Coordinates employees, tracks assignments, builds knowledge base
 */

class Orchestrator {
  constructor() {
    this.employeesDir = './employees';
    this.reportsDir = './reports';
    this.assignmentsDir = './assignments';
    this.knowledgeBaseDir = './knowledge-base';
    
    this.init();
  }

  init() {
    // Create directories if missing
    [this.employeesDir, this.reportsDir, this.assignmentsDir, this.knowledgeBaseDir].forEach(dir => {
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    });
    
    console.log('🎯 Orchestrator initialized');
    console.log(`📊 Employees: ${this.getEmployeeCount()}`);
    console.log(`📈 Reports: ${this.getReportCount()}`);
    console.log(`📋 Assignments: ${this.getAssignmentCount()}`);
  }

  // ==================== EMPLOYEE MANAGEMENT ====================

  spawnEmployee(config) {
    const id = this.generateId('EMP');
    const employee = {
      id,
      name: config.name || `Larry-${config.role}`,
      role: config.role,
      specialization: config.specialization || 'general',
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      config: {
        capital: config.capital || 0,
        strategy: config.strategy || 'balanced',
        riskLevel: config.riskLevel || 'medium',
        autoTrade: config.autoTrade || false,
        ...config
      },
      stats: {
        assignmentsCompleted: 0,
        assignmentsFailed: 0,
        totalProfit: 0,
        uptime: 0
      }
    };

    this.saveEmployee(employee);
    console.log(`\n✅ Employee spawned: ${employee.name} (${id})`);
    console.log(`Role: ${config.role} | Capital: $${config.capital || 0}`);
    
    return employee;
  }

  getEmployee(id) {
    const file = path.join(this.employeesDir, `${id}.json`);
    if (fs.existsSync(file)) {
      return JSON.parse(fs.readFileSync(file, 'utf8'));
    }
    return null;
  }

  getAllEmployees() {
    const files = fs.readdirSync(this.employeesDir).filter(f => f.endsWith('.json'));
    return files.map(f => JSON.parse(fs.readFileSync(path.join(this.employeesDir, f), 'utf8')));
  }

  getEmployeeCount() {
    return fs.readdirSync(this.employeesDir).filter(f => f.endsWith('.json')).length;
  }

  saveEmployee(employee) {
    const file = path.join(this.employeesDir, `${employee.id}.json`);
    fs.writeFileSync(file, JSON.stringify(employee, null, 2));
  }

  // ==================== ASSIGNMENT MANAGEMENT ====================

  createAssignment(employeeId, taskConfig) {
    const id = this.generateId('ASGN');
    const assignment = {
      id,
      employeeId,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
      deadline: taskConfig.deadline || null,
      task: taskConfig.task,
      objective: taskConfig.objective,
      resources: taskConfig.resources || [],
      constraints: taskConfig.constraints || [],
      successCriteria: taskConfig.successCriteria || [],
      priority: taskConfig.priority || 'NORMAL'
    };

    this.saveAssignment(assignment);
    
    // Update employee current assignment
    const employee = this.getEmployee(employeeId);
    if (employee) {
      employee.currentAssignment = id;
      this.saveEmployee(employee);
    }

    console.log(`\n📋 Assignment created: ${id}`);
    console.log(`Employee: ${employeeId}`);
    console.log(`Task: ${taskConfig.task}`);
    
    return assignment;
  }

  getAssignment(id) {
    const file = path.join(this.assignmentsDir, `${id}.json`);
    if (fs.existsSync(file)) {
      return JSON.parse(fs.readFileSync(file, 'utf8'));
    }
    return null;
  }

  getAssignmentCount() {
    return fs.readdirSync(this.assignmentsDir).filter(f => f.endsWith('.json')).length;
  }

  saveAssignment(assignment) {
    const file = path.join(this.assignmentsDir, `${assignment.id}.json`);
    fs.writeFileSync(file, JSON.stringify(assignment, null, 2));
  }

  // ==================== REPORTING SYSTEM ====================

  submitReport(employeeId, assignmentId, reportData) {
    const id = this.generateId('RPT');
    const report = {
      id,
      employeeId,
      assignmentId,
      timestamp: new Date().toISOString(),
      outcome: reportData.outcome || 'PENDING',
      summary: reportData.summary,
      metrics: reportData.metrics || {},
      learnings: reportData.learnings || [],
      blockers: reportData.blockers || [],
      nextActions: reportData.nextActions || [],
      attachments: reportData.attachments || []
    };

    this.saveReport(report);
    
    // Update assignment status
    const assignment = this.getAssignment(assignmentId);
    if (assignment) {
      assignment.status = report.outcome === 'SUCCESS' ? 'COMPLETED' : 
                         report.outcome === 'FAILURE' ? 'FAILED' : 'IN_PROGRESS';
      assignment.reportId = id;
      this.saveAssignment(assignment);
    }

    // Update employee stats
    const employee = this.getEmployee(employeeId);
    if (employee) {
      employee.stats.assignmentsCompleted += report.outcome === 'SUCCESS' ? 1 : 0;
      employee.stats.assignmentsFailed += report.outcome === 'FAILURE' ? 1 : 0;
      employee.stats.totalProfit += report.metrics.profit || 0;
      this.saveEmployee(employee);
    }

    // Add to knowledge base
    this.addToKnowledgeBase(report);

    console.log(`\n📊 Report submitted: ${id}`);
    console.log(`Outcome: ${report.outcome}`);
    console.log(`Summary: ${report.summary}`);
    
    return report;
  }

  getReport(id) {
    const file = path.join(this.reportsDir, `${id}.json`);
    if (fs.existsSync(file)) {
      return JSON.parse(fs.readFileSync(file, 'utf8'));
    }
    return null;
  }

  getReportsByEmployee(employeeId) {
    const files = fs.readdirSync(this.reportsDir).filter(f => f.endsWith('.json'));
    return files
      .map(f => JSON.parse(fs.readFileSync(path.join(this.reportsDir, f), 'utf8')))
      .filter(r => r.employeeId === employeeId);
  }

  getReportCount() {
    return fs.readdirSync(this.reportsDir).filter(f => f.endsWith('.json')).length;
  }

  saveReport(report) {
    const file = path.join(this.reportsDir, `${report.id}.json`);
    fs.writeFileSync(file, JSON.stringify(report, null, 2));
  }

  // ==================== KNOWLEDGE BASE ====================

  addToKnowledgeBase(report) {
    const kbFile = path.join(this.knowledgeBaseDir, 'learnings.md');
    const timestamp = new Date().toISOString();
    
    let entry = `\n## ${timestamp} - ${report.employeeId}\n\n`;
    entry += `**Outcome:** ${report.outcome}\n`;
    entry += `**Summary:** ${report.summary}\n\n`;
    
    if (report.learnings && report.learnings.length > 0) {
      entry += `**Learnings:**\n`;
      report.learnings.forEach(l => entry += `- ${l}\n`);
      entry += '\n';
    }
    
    if (report.metrics && Object.keys(report.metrics).length > 0) {
      entry += `**Metrics:**\n`;
      Object.entries(report.metrics).forEach(([k, v]) => {
        entry += `- ${k}: ${v}\n`;
      });
      entry += '\n';
    }

    // Append to file
    fs.appendFileSync(kbFile, entry);
  }

  searchKnowledgeBase(query) {
    const kbFile = path.join(this.knowledgeBaseDir, 'learnings.md');
    if (!fs.existsSync(kbFile)) return [];
    
    const content = fs.readFileSync(kbFile, 'utf8');
    const sections = content.split('## ').slice(1); // Split by headers
    
    return sections
      .filter(section => section.toLowerCase().includes(query.toLowerCase()))
      .map(section => '## ' + section);
  }

  // ==================== DASHBOARD ====================

  getDashboard() {
    const employees = this.getAllEmployees();
    const reports = fs.readdirSync(this.reportsDir)
      .map(f => JSON.parse(fs.readFileSync(path.join(this.reportsDir, f), 'utf8')));
    
    return {
      summary: {
        totalEmployees: employees.length,
        activeEmployees: employees.filter(e => e.status === 'ACTIVE').length,
        totalAssignments: this.getAssignmentCount(),
        totalReports: this.getReportCount(),
        totalProfit: reports.reduce((sum, r) => sum + (r.metrics.profit || 0), 0)
      },
      employees: employees.map(e => ({
        id: e.id,
        name: e.name,
        role: e.role,
        status: e.status,
        currentAssignment: e.currentAssignment,
        stats: e.stats
      })),
      recentReports: reports
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        .slice(0, 5)
    };
  }

  printDashboard() {
    const dashboard = this.getDashboard();
    
    console.log('\n═══════════════════════════════════════════');
    console.log('           ORCHESTRATOR DASHBOARD');
    console.log('═══════════════════════════════════════════');
    console.log(`Total Employees: ${dashboard.summary.totalEmployees}`);
    console.log(`Active: ${dashboard.summary.activeEmployees}`);
    console.log(`Total Profit: $${dashboard.summary.totalProfit.toFixed(2)}`);
    console.log(`Reports: ${dashboard.summary.totalReports}`);
    console.log('───────────────────────────────────────────');
    
    console.log('\n👥 EMPLOYEES:');
    dashboard.employees.forEach(e => {
      console.log(`  ${e.id}: ${e.name} (${e.role}) - ${e.status}`);
      console.log(`    Profit: $${e.stats.totalProfit.toFixed(2)} | Completed: ${e.stats.assignmentsCompleted}`);
    });
    
    console.log('\n📊 RECENT REPORTS:');
    dashboard.recentReports.forEach(r => {
      console.log(`  ${r.id}: ${r.outcome} - ${r.summary.substring(0, 50)}...`);
    });
    
    console.log('═══════════════════════════════════════════\n');
  }

  // ==================== UTILITIES ====================

  generateId(prefix) {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 5).toUpperCase();
    return `${prefix}-${timestamp}-${random}`;
  }
}

// Export for use
module.exports = Orchestrator;

// If run directly, show dashboard
if (require.main === module) {
  const orch = new Orchestrator();
  orch.printDashboard();
  
  console.log('\nCommands:');
  console.log('  orch.spawnEmployee({role: "trader", capital: 20})');
  console.log('  orch.createAssignment("EMP-XXX", {task: "..."})');
  console.log('  orch.submitReport("EMP-XXX", "ASGN-XXX", {...})');
  console.log('  orch.printDashboard()');
}
