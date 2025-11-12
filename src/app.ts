import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import config from '~/config';
import { handleError } from '~/src/utils';
import routes from '~/routes';

// Initialize Express
const app = express();

// Parse JSON and URL-encoded bodies
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Configure CORS
const corsOptions = {
  origin: config.env.ORIGINS.split(','),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};
app.use(cors(corsOptions));

// Root route
app.get('/', (req, res) => {
  res.send('Hello World');
});

// Routes
app.use('/api', routes);

// Handle all preflight requests exceptionally.
app.options('{*any}', cors());

// Centralized error middleware

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) =>
  handleError(err, res),
);

export default app;
