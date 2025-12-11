import { PrismaClient } from '@prisma/client';
import { calculateMonthsPassed, calculateBalance, calculateTaxRate } from '../utils/dateUtils';
import HttpError from '../utils/httpError';
import { serializeDecimal } from '../utils/serializer';

const prisma = new PrismaClient();

export async function createInvestment(data: { owner: string; creationDate: string; amount: number }) {
  const creationDate = new Date(data.creationDate);
  if (creationDate > new Date()) throw new HttpError(400, 'Creation date cannot be in the future');
  if (data.amount <= 0) throw new HttpError(400, 'Amount must be positive');

  return prisma.investment.create({
    data: {
      owner: data.owner,
      initialAmount: data.amount,
      creationDate,
    },
  });
}

export async function getInvestment(id: number, referenceDate = new Date()) {
  const inv = await prisma.investment.findUnique({ where: { id } });
  if (!inv) throw new HttpError(404, 'Investment not found');

  const creationDate = inv.creationDate;
  const months = calculateMonthsPassed(creationDate, referenceDate);

  if (inv.withdrawalDate) {
    // Já retirado → retorna valor líquido final
    return {
      id: inv.id,
      owner: inv.owner,
      initialAmount: serializeDecimal(Number(inv.initialAmount)),
      expectedBalance: serializeDecimal(Number(inv.withdrawnAmount!)),
      withdrawn: true,
      withdrawalDate: inv.withdrawalDate,
    };
  }

  const balance = calculateBalance(Number(inv.initialAmount), months);

  return {
    id: inv.id,
    owner: inv.owner,
    initialAmount: serializeDecimal(Number(inv.initialAmount)),
    expectedBalance: serializeDecimal(balance),
    withdrawn: false,
  };
}

export async function withdrawInvestment(id: number, withdrawalDateStr: string) {
  const withdrawalDate = new Date(withdrawalDateStr);
  const now = new Date();
  if (withdrawalDate > now) throw new HttpError(400, 'Withdrawal date cannot be in the future');

  const inv = await prisma.investment.findUnique({ where: { id } });
  if (!inv) throw new HttpError(404, 'Investment not found');
  if (inv.withdrawalDate) throw new HttpError(409, 'Investment already withdrawn');

  if (withdrawalDate < inv.creationDate) {
    throw new HttpError(400, 'Withdrawal date cannot be before creation date');
  }

  const months = calculateMonthsPassed(inv.creationDate, withdrawalDate);
  const grossBalance = calculateBalance(Number(inv.initialAmount), months);
  const gains = grossBalance - Number(inv.initialAmount);

  const taxRate = calculateTaxRate(inv.creationDate, withdrawalDate);
  const tax = Number((gains * taxRate).toFixed(2));
  const netAmount = Number((grossBalance - tax).toFixed(2));

  return prisma.investment.update({
    where: { id },
    data: {
      withdrawalDate,
      withdrawnAmount: netAmount,
    },
  });
}

export async function listInvestments(owner: string, page = 1, limit = 10) {
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    prisma.investment.findMany({
      where: { owner },
      orderBy: { creationDate: 'desc' },
      skip,
      take: limit,
    }),
    prisma.investment.count({ where: { owner } }),
  ]);

  const investments = await Promise.all(
    items.map(async (inv) => await getInvestment(inv.id))
  );

  return {
    data: investments,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  };
}