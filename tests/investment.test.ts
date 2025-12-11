import request from 'supertest';
import app from '../src/app';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

beforeAll(async () => {
  await prisma.$executeRaw`DELETE FROM investments`;
});

describe('Investment API', () => {
  it('should create and calculate balance correctly', async () => {
    const createRes = await request(app)
      .post('/api/investments')
      .send({
        owner: "john",
        creation_date: "2023-01-15",
        amount: 1000
      })
      .expect(201);

    const id = createRes.body.id;

    // 2 anos depois → deve ter ~13 meses de rendimento (janeiro 2025)
    const viewRes = await request(app)
      .get(`/api/investments/${id}`)
      .query({ ref_date: "2025-02-15" }) // opcional, se quiser forçar data
      .expect(200);

    expect(viewRes.body.expectedBalance).toBeGreaterThan(1100);
  });

  it('applies correct tax rates on withdrawal (three brackets)', async () => {
    // less than 1 year -> 22.5%
    const lessRes = await request(app)
      .post('/api/investments')
      .send({ owner: 'tax', creation_date: '2024-08-01', amount: 1000 })
      .expect(201);
    const lessId = lessRes.body.id;
    const withdrawLess = await request(app)
      .post(`/api/investments/${lessId}/withdraw`)
      .send({ withdrawal_date: '2025-02-01' })
      .expect(200);
    const withdrawnLess = Number(withdrawLess.body.withdrawnAmount);

    // between 1 and 2 years -> 18.5%
    const midRes = await request(app)
      .post('/api/investments')
      .send({ owner: 'tax', creation_date: '2023-08-01', amount: 1000 })
      .expect(201);
    const midId = midRes.body.id;
    const withdrawMid = await request(app)
      .post(`/api/investments/${midId}/withdraw`)
      .send({ withdrawal_date: '2025-02-01' })
      .expect(200);
    const withdrawnMid = Number(withdrawMid.body.withdrawnAmount);

    // older than 2 years -> 15%
    const oldRes = await request(app)
      .post('/api/investments')
      .send({ owner: 'tax', creation_date: '2022-01-01', amount: 1000 })
      .expect(201);
    const oldId = oldRes.body.id;
    const withdrawOld = await request(app)
      .post(`/api/investments/${oldId}/withdraw`)
      .send({ withdrawal_date: '2025-02-01' })
      .expect(200);
    const withdrawnOld = Number(withdrawOld.body.withdrawnAmount);

    expect(withdrawnLess).toBeLessThan(withdrawnMid);
    expect(withdrawnMid).toBeLessThan(withdrawnOld);
  });

  it('rejects withdrawal before creation date', async () => {
    const res = await request(app)
      .post('/api/investments')
      .send({ owner: 'bad', creation_date: '2024-01-01', amount: 500 })
      .expect(201);
    const id = res.body.id;

    await request(app)
      .post(`/api/investments/${id}/withdraw`)
      .send({ withdrawal_date: '2023-12-31' })
      .expect(400);
  });

  it('paginates investments correctly', async () => {
    const owner = 'paginated';
    // Create 5 investments
    for (let i = 0; i < 5; i++) {
      await request(app)
        .post('/api/investments')
        .send({ owner, creation_date: `2024-0${i + 1}-01`, amount: 100 * (i + 1) })
        .expect(201);
    }

    // Page 1, limit 2
    const page1 = await request(app)
      .get('/api/investments')
      .query({ owner, page: 1, limit: 2 })
      .expect(200);
    expect(page1.body.data.length).toBe(2);
    expect(page1.body.pagination.page).toBe(1);
    expect(page1.body.pagination.total).toBe(5);
    expect(page1.body.pagination.pages).toBe(3);

    // Page 2
    const page2 = await request(app)
      .get('/api/investments')
      .query({ owner, page: 2, limit: 2 })
      .expect(200);
    expect(page2.body.data.length).toBe(2);
    expect(page2.body.pagination.page).toBe(2);

    // Page 3 (last)
    const page3 = await request(app)
      .get('/api/investments')
      .query({ owner, page: 3, limit: 2 })
      .expect(200);
    expect(page3.body.data.length).toBe(1);
    expect(page3.body.pagination.page).toBe(3);
  });
});