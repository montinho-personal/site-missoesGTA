// Mensuração só depois do consentimento (LGPD). Sem consentimento, track() não faz nada.
export type TrackEvent =
  | "search" | "search_no_results" | "search_result_click"
  | "view_discovery" | "category_click" | "filter_use"
  | "cta_click" | "view_app_landing" | "app_interest_click" | "begin_checkout" | "purchase"
  | "waitlist_signup" | "share" | "favorite_add" | "favorite_remove"
  | "spoiler_toggle" | "spoiler_reveal" | "submission_sent" | "video_play"
  // Ferramentas (docs/19): "tool_*" vale para qualquer ferramenta; "safe_*" é do buscador de códigos de cofres.
  | "tool_view" | "article_tool_cta_clicked"
  // Comparadores de veículos e de armas: só id do item, quantos escolhidos, filtro e o termo limpo por limparTermo.
  | "tool_compare_added" | "tool_compare_done" | "tool_compare_search" | "tool_compare_search_no_results"
  | "safe_search" | "safe_search_no_results" | "safe_filter_used" | "safe_result_opened" | "safe_code_copied"
  | "safe_marked_completed" | "safe_related_clicked" | "safe_report_clicked"
  // Calculadora de dinheiro (docs/20). NUNCA mande valor digitado, nome de meta nem texto livre: só o modo, o lugar e faixas.
  | "money_calculator_started" | "money_calculation_completed" | "money_goal_created" | "money_goal_updated" | "money_goal_completed"
  | "money_session_planned" | "money_session_registered" | "money_activity_compared" | "money_scenario_compared"
  | "money_recommendation_clicked" | "money_safe_integration_clicked" | "money_history_viewed"
  // Radar de carros raros (docs/21). O texto da busca passa por limparTermo; nada de texto livre além disso.
  | "vehicle_search" | "vehicle_search_no_results" | "vehicle_filter_used" | "vehicle_card_clicked" | "vehicle_added_to_wishlist" | "vehicle_marked_found"
  | "vehicle_collection_viewed" | "vehicle_identification_started" | "vehicle_identification_completed" | "vehicle_hunt_started" | "vehicle_goal_created"
  | "vehicle_report_clicked" | "vehicle_related_clicked"
  // Calculadora de venda de carros (docs/22). Nenhum valor digitado sai do aparelho: só modo, lugar e id de veículo.
  | "vehicle_sale_calculator_started" | "vehicle_sale_calculation_completed" | "vehicle_sale_vehicle_selected" | "vehicle_sale_manual_values_used"
  | "vehicle_repair_simulation_completed" | "vehicle_sale_comparison_completed" | "vehicle_sale_ranking_viewed" | "vehicle_sale_location_viewed"
  | "vehicle_sale_compatibility_checked" | "vehicle_sell_or_keep_compared" | "vehicle_sale_goal_linked" | "vehicle_sale_simulation_saved"
  | "vehicle_transaction_registered" | "vehicle_sale_report_submitted" | "vehicle_locator_clicked" | "money_calculator_clicked"
  // Faro de Grana, o localizador de dinheiro escondido (docs/23). Nenhum valor digitado sai do aparelho: só modo, filtro, lugar e id de ficha.
  | "hidden_money_search" | "hidden_money_search_no_results" | "hidden_money_filter_used" | "hidden_money_region_selected" | "hidden_money_checklist_viewed"
  | "hidden_reward_viewed" | "hidden_reward_favorited" | "hidden_reward_marked_found" | "hidden_reward_collected" | "hidden_reward_collection_undone"
  | "hidden_reward_income_registered" | "hidden_reward_goal_linked" | "hidden_reward_report_clicked" | "treasure_hunt_started" | "safe_tool_clicked"
  // Corre Fora do Radar, o localizador de missões e eventos (docs/24). Só modo, filtro, degrau da dica, passo e id de ficha: nada do que identifica a pessoa.
  | "secret_mission_search" | "secret_mission_search_no_results" | "mission_filter_used" | "mission_availability_checked" | "mission_details_viewed"
  | "mission_favorited" | "mission_guide_started" | "mission_guide_resumed" | "mission_step_completed" | "mission_marked_completed" | "mission_hint_revealed"
  | "mission_failure_help_viewed" | "mission_missable_warning_viewed" | "mission_recommendation_clicked" | "mission_identification_started"
  | "mission_reward_goal_linked" | "mission_report_submitted"
  // Arsenal Escondido, o localizador de armas (docs/25). Só modo, filtro, lugar e id de ficha.
  | "weapon_search" | "weapon_search_no_results" | "weapon_filter_used" | "weapon_card_clicked" | "weapon_wishlisted" | "weapon_collected"
  | "weapon_collection_undone" | "weapon_arsenal_viewed" | "weapon_report_clicked"
  // Tradutor de carros da vida real (docs/27). Nada do que a pessoa digita sai do aparelho: só se achou, quantos e o id do veículo.
  | "real_car_search" | "real_car_search_no_results" | "real_car_result_clicked";

const KEY = "gs:consent";
export const getConsent = (): "granted" | "denied" | null => {
  try { return localStorage.getItem(KEY) as "granted" | "denied" | null; } catch { return null; }
};
export const setConsent = (v: "granted" | "denied") => {
  try { localStorage.setItem(KEY, v); } catch {}
  window.dispatchEvent(new CustomEvent("gs:consent", { detail: v }));
};

declare global { interface Window { dataLayer?: Record<string, unknown>[] } }

declare global { interface Window { gtag?: (...args: unknown[]) => void } }

/** Nomes recomendados do GA4 (aparecem prontos nos relatórios). Os outros vão com o nome daqui. */
const GA4_NAME: Partial<Record<TrackEvent, string>> = { waitlist_signup: "generate_lead", search: "search" };

type Params = Record<string, unknown>;

export function track(event: TrackEvent, params: Params = {}) {
  if (typeof window === "undefined" || getConsent() !== "granted") return;
  if (window.gtag) window.gtag("event", GA4_NAME[event] ?? event, params);
  else { window.dataLayer = window.dataLayer || []; window.dataLayer.push({ event, ...params }); }
}

/** O produto, no formato de comércio eletrônico do GA4. */
export const APP_ITEM = { item_id: "app-ms6", item_name: "App Missões Secretas GTA 6", item_category: "Aplicativo", quantity: 1 };
export const ecommerce = (cents: number, extra: Params = {}): Params => ({ currency: "BRL", value: cents / 100, items: [{ ...APP_ITEM, price: cents / 100 }], ...extra });
