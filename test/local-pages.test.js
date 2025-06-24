const { TextEncoder, TextDecoder } = require('util');
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;
global.setImmediate = require('timers').setImmediate;
const request = require('supertest');
const app = require('../server');

describe('Local Page Routes', () => {

    describe('GET /kleine-klussen/:plaats', () => {
        it('should return 200 OK for a valid "plaats"', async () => {
            const res = await request(app).get('/kleine-klussen/den-helder');
            expect(res.statusCode).toEqual(200);
        });
    });

    describe('GET /klus/:serviceSlug/:locationSlug', () => {
        it('should return 200 OK for a valid service and location', async () => {
            const res = await request(app).get('/klus/schutting-laten-plaatsen/den-helder');
            expect(res.statusCode).toEqual(200);
        });

        it('should return 404 Not Found for a non-existent service', async () => {
            const res = await request(app).get('/klus/non-existent-service/den-helder');
            expect(res.statusCode).toEqual(404);
        });

        it('should return 404 Not Found for a non-existent location', async () => {
            const res = await request(app).get('/klus/schutting-laten-plaatsen/non-existent-place');
            expect(res.statusCode).toEqual(404);
        });
    });
});