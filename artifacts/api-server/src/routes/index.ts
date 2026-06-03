import { Router, type IRouter } from "express";
import healthRouter from "./health";
import auditoriasRouter from "./auditorias";
import extratosRouter from "./extratos";
import lancamentosRouter from "./lancamentos";
import relatoriosRouter from "./relatorios";

const router: IRouter = Router();

router.use(healthRouter);
router.use(auditoriasRouter);
router.use(extratosRouter);
router.use(lancamentosRouter);
router.use(relatoriosRouter);

export default router;
