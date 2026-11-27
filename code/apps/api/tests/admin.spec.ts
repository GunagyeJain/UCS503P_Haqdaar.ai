import { ServiceUnavailableException } from '@nestjs/common';
import { AdminService } from '../src/admin/admin.service';

/** UC-06 on the hosted (serverless) API: a run must be refused before anything is written. */
describe('AdminService.startRun on a serverless host', () => {
  const runRepo = { findRunning: jest.fn(), create: jest.fn(), markFailed: jest.fn() };
  const admin = new AdminService({} as never, {} as never, {} as never, runRepo as never, {} as never);

  beforeEach(() => {
    process.env.VERCEL = '1';
    jest.clearAllMocks();
  });
  afterAll(() => {
    delete process.env.VERCEL;
  });

  it('refuses with 503 and points to the CLI and the scheduled workflow', async () => {
    await expect(admin.startRun('refresh')).rejects.toBeInstanceOf(ServiceUnavailableException);
    await expect(admin.startRun('ingest')).rejects.toThrow(/CLI|workflow/);
  });

  it('does not create or touch any run record', async () => {
    await admin.startRun('refresh').catch(() => {});
    expect(runRepo.findRunning).not.toHaveBeenCalled();
    expect(runRepo.create).not.toHaveBeenCalled();
    expect(runRepo.markFailed).not.toHaveBeenCalled();
  });
});
