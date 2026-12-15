const { Op, Transaction } = require("sequelize");
const { IdentityError } = require("./identity.service");
const { createAgentsService, contextHash } = require("./agents.service");
const { createTools, has } = require("./agents/tools");
const { STALE_AFTER_MS } = require("./deadline");
const fail = (status, code, message) => {
  throw new IdentityError(status, code, message);
};
async function currentPolicySourceAccess(m, sourceId, route) {
  const match = /^politica:(\d+)$/.exec(String(sourceId || ""));
  if (!match || route !== "/politicas/privacidad") return false;
  return Boolean(
    await m.Politica.findOne({
      attributes: ["id"],
      where: {
        id: match[1],
        tipo: "privacidad",
        vigente: true,
        estado: "publicada",
      },
    }),
  );
}
function createNoriService(m, { provider } = {}) {
  const agents = createAgentsService(m, { provider }),
    tools = createTools(m);
  const owner = (auth) => ({
    usuario_id: auth.user.id,
    empresa_id: auth.company?.id || null,
  });
  const dto = (row) => ({
    id: String(row.id),
    contexto: row.contexto_json,
    creada_en: row.creada_en,
    actualizada_en: row.actualizada_en,
  });
  const executionInput = (c, t) => ({
    ...(t.ruta_json?.contexto || c.contexto_json),
    pregunta: t.ruta_json?.consulta || t.pregunta,
    clave_cliente: t.clave_cliente,
  });
  async function access(auth, id) {
    const c = await m.ConversacionIA.findOne({ where: { id, ...owner(auth) } });
    if (!c) fail(404, "NOT_FOUND", "No encontramos esta conversación.");
    return c;
  }
  async function visible(auth, c, t, e) {
    const frame =
      t.ruta_json?.contexto ||
      (t.ruta_json?.agente ? { agente: t.ruta_json.agente } : c.contexto_json);
    if (!has(auth, frame.agente)) return false;
    if (frame.agente === "AG-08" && frame.caso_id) {
      const incident = await m.Incidencia.findOne({
        where: { id: frame.caso_id, revisor_id: auth.user.id },
      });
      if (!incident) return false;
    }
    const materials = require("./materials.service").createMaterialsService(m),
      ops = require("./operations.service").createOperationsService(m);
    try {
      for (const action of t.ruta_json?.acciones || []) {
        if (action.tipo === "oferta" || action.tipo === "necesidad")
          await materials.get(auth, action.tipo, action.id);
        else if (action.tipo === "solicitud")
          await ops.requestAccess(auth, action.id);
        else if (action.tipo === "caso") {
          if (
            !(await m.Incidencia.findOne({
              where: { id: action.id, revisor_id: auth.user.id },
            }))
          )
            return false;
        } else return false;
      }
      for (const s of e?.fuentes_json || []) {
        const [kind, id] = s.id.split(":");
        if (kind === "oferta") {
          if (s.ruta.startsWith("/mi-espacio/ofertas/"))
            await materials.get(auth, "oferta", id);
          else await materials.publicGet(id);
        } else if (kind === "necesidad")
          await materials.get(auth, "necesidad", id);
        else if (kind === "solicitud") await ops.requestAccess(auth, id);
        else if (kind === "acuerdo") await ops.agreementAccess(auth, id);
        else if (kind === "fragmento")
          await require("./documents.service")
            .createDocumentsService(m)
            .sourceAccess(auth, id);
        else if (kind === "politica") {
          if (!(await currentPolicySourceAccess(m, s.id, s.ruta))) return false;
        } else if (kind === "soporte" && id !== "lista")
          await require("./support.service").createSupportService(m).detail(auth, id);
        else if (kind === "plataforma" && (auth.company || !auth.permissions.includes("ag09.global")))
          return false;
        else if (!["capacidades", "catalogos", "indicadores", "comparacion", "plataforma", "soporte"].includes(kind))
          return false;
      }
      return true;
    } catch (error) {
      if (error instanceof IdentityError) return false;
      throw error;
    }
  }
  async function reconcile(c, t) {
    let e = t.ejecucion_id
      ? await m.EjecucionIA.findByPk(t.ejecucion_id)
      : await m.EjecucionIA.findOne({
          where: { usuario_id: t.usuario_id, clave_cliente: t.clave_cliente },
        });
    if (e) {
      const { clave_cliente, ...input } = executionInput(c, t);
      if (
        String(e.usuario_id) !== String(t.usuario_id) ||
        e.entrada_hash !== contextHash(input) ||
        !e.version_prompt.endsWith("+nori-1")
      )
        e = null;
      if (
        e?.estado === "pendiente" &&
        Date.now() - new Date(e.fecha).getTime() > STALE_AFTER_MS
      ) {
        await m.EjecucionIA.update(
          { estado: "fallida", error_codigo: "AI_INTERRUPTED" },
          { where: { id: e.id, estado: "pendiente" } },
        );
        await e.reload();
      }
      if (e && (!t.ejecucion_id || t.estado !== e.estado))
        await t.update({ ejecucion_id: e.id, estado: e.estado });
    }
    return e;
  }
  function turnDto(t, e) {
    const stale =
      (!e || e.estado === "pendiente") &&
      t.estado === "pendiente" &&
      Date.now() - new Date(t.fecha).getTime() > STALE_AFTER_MS;
    return {
      id: String(t.id),
      clave_cliente: t.clave_cliente,
      pregunta: t.pregunta,
      fecha: t.fecha,
      estado:
        stale || e?.error_codigo === "AI_INTERRUPTED"
          ? "interrumpida"
          : e?.estado || t.estado,
      respuesta:
        e?.estado === "completada"
          ? e.respuesta_json
          : t.estado === "completada"
            ? t.ruta_json?.respuesta || null
            : null,
      acciones: t.ruta_json?.acciones || [],
      especialista: t.ruta_json?.agente || null,
      error_codigo:
        e?.error_codigo || t.error_codigo || (stale ? "AI_INTERRUPTED" : null),
      reintentar_en:
        e?.estado === "fallida"
          ? e.respuesta_json?.reintentar_en || null
          : null,
    };
  }
  return {
    async list(auth, before) {
      const rows = await m.ConversacionIA.findAll({
        where: {
          ...owner(auth),
          ...(before ? { id: { [Op.lt]: before } } : {}),
        },
        order: [["id", "DESC"]],
        limit: 21,
      });
      return {
        conversaciones: rows
          .slice(0, 20)
          .filter((c) => has(auth, c.contexto_json.agente))
          .map(dto),
        siguiente: rows.length > 20 ? String(rows[19].id) : null,
      };
    },
    async create(auth, data) {
      const prepared = await tools.prepare(auth, {
        ...data.contexto,
        pregunta: "Conversación con Nori",
      });
      return m.sequelize.transaction(
        { isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED },
        async (transaction) => {
          const user = await m.Usuario.findOne({
            where: { id: auth.user.id, estado: "activo" },
            transaction,
            lock: transaction.LOCK.UPDATE,
          });
          if (!user)
            fail(401, "SESSION_REQUIRED", "Tu sesión ya no está disponible.");
          const prior = await m.ConversacionIA.findOne({
            where: {
              usuario_id: auth.user.id,
              clave_cliente: data.clave_cliente,
            },
            transaction,
          });
          if (prior) {
            if (contextHash(prior.contexto_json) !== contextHash(data.contexto))
              fail(409, "AI_KEY_CONFLICT", "La clave corresponde a otro chat.");
            return dto(prior);
          }
          const c = await m.ConversacionIA.create(
            {
              ...owner(auth),
              clave_cliente: data.clave_cliente,
              contexto_json: data.contexto,
              contexto_hash: contextHash(prepared.sources),
              creada_en: new Date(),
              actualizada_en: new Date(),
            },
            { transaction },
          );
          await m.Auditoria.create(
            {
              actor_id: auth.user.id,
              empresa_id: auth.company?.id || null,
              accion: "ia.chat_creado",
              recurso_tipo: "conversacion_ia",
              recurso_id: c.id,
              request_id: data.clave_cliente,
              fecha: new Date(),
              motivo: "Conversación privada solicitada por su titular",
              detalle: { agente: data.contexto.agente },
            },
            { transaction },
          );
          return dto(c);
        },
      );
    },
    async detail(auth, id, before) {
      const c = await access(auth, id),
        rows = await m.TurnoIA.findAll({
          where: {
            conversacion_id: id,
            ...(before ? { id: { [Op.lt]: before } } : {}),
          },
          order: [["id", "DESC"]],
          limit: 21,
        });
      const turns = [];
      for (const row of rows.slice(0, 20).reverse()) {
        const e = await reconcile(c, row);
        turns.push(
          (await visible(auth, c, row, e))
            ? turnDto(row, e)
            : {
                id: String(row.id),
                clave_cliente: row.clave_cliente,
                pregunta: "Contenido no disponible con tus permisos actuales.",
                fecha: row.fecha,
                estado: "restringida",
                respuesta: null,
                acciones: [],
                error_codigo: "AI_HISTORY_RESTRICTED",
              },
        );
      }
      return {
        conversacion: dto(c),
        turnos: turns,
        anterior: rows.length > 20 ? String(rows[19].id) : null,
      };
    },
    async send(auth, id, data, refresh = async () => auth, deadline) {
      deadline?.check();
      const c = await access(auth, id);
      await require("./ai-administration.service").enabled(
        m,
        c.contexto_json.agente,
      );
      const turn = await m.sequelize.transaction(async (transaction) => {
        deadline?.check();
        await m.ConversacionIA.findByPk(c.id, {
          transaction,
          lock: transaction.LOCK.UPDATE,
        });
        const prior = await m.TurnoIA.findOne({
          where: {
            usuario_id: auth.user.id,
            clave_cliente: data.clave_cliente,
          },
          transaction,
        });
        if (prior) {
          if (
            String(prior.conversacion_id) !== String(c.id) ||
            prior.pregunta !== data.pregunta ||
            contextHash(prior.ruta_json?.seleccion || null) !==
              contextHash(data.seleccion || null)
          )
            fail(
              409,
              "AI_KEY_CONFLICT",
              "La clave de reintento corresponde a otro mensaje.",
            );
          return { row: prior, existing: true };
        }
        if (
          await m.EjecucionIA.count({
            where: {
              usuario_id: auth.user.id,
              clave_cliente: data.clave_cliente,
            },
            transaction,
          })
        )
          fail(
            409,
            "AI_KEY_CONFLICT",
            "La clave pertenece a una consulta anterior.",
          );
        if (
          await m.TurnoIA.count({
            where: {
              conversacion_id: c.id,
              estado: "pendiente",
              fecha: { [Op.gte]: new Date(Date.now() - STALE_AFTER_MS) },
            },
            transaction,
          })
        )
          fail(409, "AI_BUSY", "Esperá a que termine el mensaje en curso.");
        const row = await m.TurnoIA.create(
          {
            conversacion_id: c.id,
            usuario_id: auth.user.id,
            clave_cliente: data.clave_cliente,
            pregunta: data.pregunta,
            ruta_json: data.seleccion ? { seleccion: data.seleccion } : null,
            estado: "pendiente",
            fecha: new Date(),
          },
          { transaction },
        );
        await c.update({ actualizada_en: new Date() }, { transaction });
        return { row, existing: false };
      });
      if (turn.existing) {
        const e = await reconcile(c, turn.row);
        const fresh = await refresh();
        await access(fresh, id);
        if (!(await visible(fresh, c, turn.row, e)))
          fail(
            403,
            "AI_FORBIDDEN",
            "Tu función no permite recuperar esta respuesta.",
          );
        return { turno: turnDto(turn.row, e), reutilizado: true };
      }
      try {
        deadline?.check();
        if (c.contexto_json.agente === "AG-01") {
          const previous = await m.TurnoIA.findOne({
            where: {
              conversacion_id: c.id,
              id: { [Op.lt]: turn.row.id },
              estado: "completada",
            },
            order: [["id", "DESC"]],
          });
          const plan = await require("./agents/orchestrator")
            .createOrchestrator(m)
            .route(await refresh(), data, previous);
          deadline?.check();
          await turn.row.update({
            ruta_json: {
              ...plan,
              ...(data.seleccion ? { seleccion: data.seleccion } : {}),
            },
          });
          await m.Auditoria.create({
            actor_id: auth.user.id,
            empresa_id: auth.company?.id || null,
            accion: "ia.orquestacion",
            recurso_tipo: "turno_ia",
            recurso_id: turn.row.id,
            request_id: data.clave_cliente,
            fecha: new Date(),
            motivo: "Derivación de Nori con herramientas permitidas",
            detalle: {
              agente: "AG-01",
              especialista: plan.agente,
              tipo: plan.respuesta ? "aclaracion" : "derivacion",
            },
          });
          if (plan.respuesta) {
            deadline?.check();
            await turn.row.update({ estado: "completada" });
            return { turno: turnDto(turn.row, null), reutilizado: false };
          }
        }
        const previous = await m.TurnoIA.findAll({
              where: {
                conversacion_id: c.id,
                id: { [Op.lt]: turn.row.id },
                estado: "completada",
              },
              order: [["id", "DESC"]],
              limit: 8,
            });
        const conversation = [];
        for (const t of previous.reverse()) {
          const e = await reconcile(c, t);
          if (!(await visible(auth, c, t, e))) continue;
          if (e?.estado === "completada")
            conversation.push({
              usuario: t.pregunta.slice(0, 1000),
              nori: e.respuesta_json.respuesta.slice(0, 3000),
            });
          else if (t.ruta_json?.respuesta && t.estado === "completada")
            conversation.push({
              usuario: t.pregunta.slice(0, 1000),
              nori: t.ruta_json.respuesta.respuesta.slice(0, 1200),
            });
        }
        while (Buffer.byteLength(JSON.stringify(conversation)) > 18000)
          conversation.shift();
        const fresh = await refresh();
        await access(fresh, id);
        const result = await agents.execute(
          fresh,
          executionInput(c, turn.row),
          refresh,
          { conversation, chat: true, deadline },
        );
        if (
          c.contexto_json.agente === "AG-01" &&
          !result.agentes_usados.includes("AG-01")
        ) {
          result.agentes_usados.unshift("AG-01");
          const execution = await m.EjecucionIA.findByPk(result.ejecucion.id);
          await execution.update({
            respuesta_json: {
              ...execution.respuesta_json,
              agentes_usados: result.agentes_usados,
            },
          });
        }
        await turn.row.update({
          estado: "completada",
          ejecucion_id: result.ejecucion.id,
        });
        await access(await refresh(), id);
        return {
          turno: turnDto(turn.row, {
            estado: "completada",
            respuesta_json: result,
          }),
          reutilizado: false,
        };
      } catch (error) {
        const e = await reconcile(c, turn.row);
        await turn.row.update({
          estado: e?.estado === "completada" ? "completada" : "fallida",
          error_codigo:
            error instanceof IdentityError ? error.code : "AI_UNAVAILABLE",
        });
        throw error;
      }
    },
  };
}
module.exports = { createNoriService, currentPolicySourceAccess };
