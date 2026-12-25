import * as service from "./stock-transfer.service.js";
const send = (fn) => async (req, res, next) => { try { res.json({ success: true, data: await fn(req) }); } catch (e) { next(e); } };
export const create = send((req) => service.createRequest(req.user, req.body));
export const list = send((req) => service.listTransfers(req.user, req.query));
export const decide = send((req) => service.decideRequest(req.user, req.params.id, req.body.decision, req.body.notes));
export const dispatch = send((req) => service.dispatchTransfer(req.user, req.params.id));
export const receive = send((req) => service.receiveTransfer(req.user, req.params.id, req.body.items));
