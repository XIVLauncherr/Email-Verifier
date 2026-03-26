import Dexie from 'dexie';

export const db = new Dexie('EmailVerificationDB');

// Define database schema
db.version(1).stores({
  users: '++id, email, passwordHash, createdAt',
  jobs: '++id, userId, fileName, totalCount, validCount, invalidCount, riskyCount, timestamp',
  results: '++id, jobId, email, status, score, reasons, timestamp'
});

/**
 * Database utility for managing auth and verification history.
 */
export class Database {
  // User Management
  static async addUser(user) {
    return await db.users.add({
      ...user,
      createdAt: Date.now()
    });
  }

  static async getUserByEmail(email) {
    return await db.users.where('email').equals(email).first();
  }

  // Job Management
  static async addJob(job) {
    return await db.jobs.add({
      ...job,
      timestamp: Date.now()
    });
  }

  static async getJobs(userId) {
    return await db.jobs.where('userId').equals(userId).reverse().toArray();
  }

  // Result Management
  static async addResults(results) {
    return await db.results.bulkAdd(results);
  }

  static async getResultsByJobId(jobId) {
    return await db.results.where('jobId').equals(jobId).toArray();
  }

  static async updateJob(jobId, updates) {
    return await db.jobs.update(jobId, updates);
  }

  static async deleteDatabase() {
    return await db.delete();
  }

  static async deleteJob(jobId) {
    await db.jobs.delete(jobId);
    await db.results.where('jobId').equals(jobId).delete();
  }
}
