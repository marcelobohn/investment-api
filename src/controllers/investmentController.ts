// src/controllers/investmentController.ts
import { Request, Response, NextFunction } from 'express';
import * as service from '../services/investmentService';
import { z } from 'zod';

const createSchema = z.object({
  owner: z.string(),
  // aceita string ou Date, e converte para Date para validação
  creation_date: z.preprocess((arg) => {
    if (typeof arg === 'string' || arg instanceof Date) return new Date(String(arg));
    return arg;
  }, z.date()),
  amount: z.number().positive(),
});

const withdrawSchema = z.object({
  withdrawal_date: z.preprocess((arg) => {
    if (typeof arg === 'string' || arg instanceof Date) return new Date(String(arg));
    return arg;
  }, z.date()),
});

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const body = createSchema.parse(req.body);
    const inv = await service.createInvestment({
      owner: body.owner,
      creationDate: (body.creation_date as Date).toISOString(),
      amount: body.amount,
    });
    res.status(201).json(inv);
  } catch (e) {
    next(e);
  }
}

export async function getOne(req: Request, res: Response, next: NextFunction) {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) throw new Error('Invalid id');

    const refDate = req.query.ref_date ? new Date(String(req.query.ref_date)) : undefined;
    const inv = await service.getInvestment(id, refDate);
    res.status(200).json(inv);
  } catch (e) {
    next(e);
  }
}

export async function withdraw(req: Request, res: Response, next: NextFunction) {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) throw new Error('Invalid id');

    const body = withdrawSchema.parse(req.body);
    const updated = await service.withdrawInvestment(id, (body.withdrawal_date as Date).toISOString());
    res.status(200).json(updated);
  } catch (e) {
    next(e);
  }
}

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const owner = String(req.query.owner || '');
    if (!owner) throw new Error('owner query param is required');
    const page = req.query.page ? Number(req.query.page) : 1;
    const limit = req.query.limit ? Number(req.query.limit) : 10;
    const data = await service.listInvestments(owner, page, limit);
    res.status(200).json(data);
  } catch (e) {
    next(e);
  }
}
