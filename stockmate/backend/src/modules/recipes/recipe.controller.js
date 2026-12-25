import * as service from "./recipe.service.js";
const send = (res, data, status = 200) => res.status(status).json({ success: true, data });
export async function list(req, res) { return send(res, await service.listRecipes(req.user.id)); }
export async function create(req, res) { return send(res, await service.createRecipeVersion(req.user.id, req.body), 201); }
export async function activate(req, res) { return send(res, await service.setRecipeActive(req.user.id, req.params.id, req.body.isActive)); }
export async function consume(req, res) { return send(res, await service.consumeRecipe(req.user.id, req.params.id, req.body)); }
