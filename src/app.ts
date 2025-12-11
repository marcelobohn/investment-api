import express, { Request, Response, NextFunction } from 'express';
import investmentRoutes from './routes/investmentRoutes';
import swaggerUi from 'swagger-ui-express';
import * as fs from 'fs';

const app = express();
app.use(express.json());

app.use('/api/investments', investmentRoutes);

// Swagger (arquivo minimal adicionado ao repositório)
let swaggerDoc = {};
try {
	swaggerDoc = JSON.parse(fs.readFileSync('./swagger.json', 'utf-8'));
	app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDoc));
} catch (e) {
	// se não existir, mantemos a aplicação funcionando
	console.warn('No swagger.json found or invalid, /api-docs disabled');
}

// Simple error handler
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
	console.error(err);
	const status = err.statusCode || err.status || 500;
	res.status(status).json({ error: err.message ?? 'Internal error' });
});

export default app;