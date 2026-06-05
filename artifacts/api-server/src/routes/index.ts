import { Router, type IRouter } from "express";
import healthRouter from "./health";
import auditoriasRouter from "./auditorias";
import extratosRouter from "./extratos";
import lancamentosRouter from "./lancamentos";
import obrasRouter from "./obras";
import relatoriosRouter from "./relatorios";
import storageRouter from "./storage";

const router: IRouter = Router();

router.use(healthRouter);
router.use(auditoriasRouter);
router.use(extratosRouter);
router.use(lancamentosRouter);
router.use(obrasRouter);
router.use(relatoriosRouter);
router.use(storageRouter);

export default router;
