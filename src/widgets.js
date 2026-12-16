// Dashboard widget: the latest consumption of the meter, plus the freshness of
// the data. Declarative content, rendered by the Gladys core.

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { isConfigured } from './config.js';
import { FEATURE, meterStatus, refreshMeter } from './devices/meter.js';

const logger = createLogger({ name: 'widgets' });

export const CONSUMPTION_WIDGET = 'consumption';
const ACTIONS = { REFRESH: 'refresh' };

const label = (en, fr, de, es) => ({ en, fr, de, es });

function status(config) {
  if (!isConfigured(config) || meterStatus.error === 'auth') {
    return {
      value: label('Check the account', 'Vérifier le compte', 'Konto prüfen', 'Revisar la cuenta'),
      color: WIDGET_COLORS.DANGER,
    };
  }
  if (meterStatus.error) {
    return {
      value: label('Error', 'Erreur', 'Fehler', 'Error'),
      color: WIDGET_COLORS.WARNING,
    };
  }
  if (!meterStatus.lastSuccessAt) {
    return {
      value: label('Waiting', 'En attente', 'Wartet', 'En espera'),
      color: WIDGET_COLORS.NEUTRAL,
    };
  }
  return {
    value: label('Up to date', 'À jour', 'Aktuell', 'Al día'),
    color: WIDGET_COLORS.SUCCESS,
  };
}

export const WIDGETS = {
  [CONSUMPTION_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${CONSUMPTION_WIDGET}`);
      const components = [];
      if (isConfigured(config)) {
        const ids = gladys.externalIds('smart-meter', config.cpe);
        components.push(
          {
            type: 'value',
            label: label('Power', 'Puissance', 'Leistung', 'Potencia'),
            icon: 'zap',
            device_feature: ids.feature(FEATURE.POWER),
          },
          {
            type: 'value',
            label: label('Today', "Aujourd'hui", 'Heute', 'Hoy'),
            icon: 'bar-chart-2',
            device_feature: ids.feature(FEATURE.DAILY),
          },
        );
      }
      components.push(
        {
          type: 'status',
          items: [
            {
              label: label('Data', 'Données', 'Daten', 'Datos'),
              icon: 'cloud',
              ...status(config),
            },
            {
              label: label(
                'Last quarter-hour',
                'Dernier quart d’heure',
                'Letzte Viertelstunde',
                'Último cuarto de hora',
              ),
              icon: 'clock',
              value: meterStatus.lastReadingAt ?? '-',
              color: WIDGET_COLORS.NEUTRAL,
            },
          ],
        },
        {
          type: 'button',
          label: label('Refresh now', 'Rafraîchir', 'Jetzt aktualisieren', 'Actualizar ahora'),
          icon: 'refresh-cw',
          style: 'secondary',
          action: { key: ACTIONS.REFRESH },
        },
      );
      return { ttl_seconds: 300, components };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${CONSUMPTION_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        const { count } = await refreshMeter(gladys, config);
        return label(
          `${count} new quarter-hour(s).`,
          `${count} nouveau(x) quart(s) d'heure.`,
          `${count} neue Viertelstunde(n).`,
          `${count} cuarto(s) de hora nuevo(s).`,
        );
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
