# E-Redes (Portugal)

Quarter-hour electricity consumption of Portuguese E-Redes smart meters.

## Requirements

You need a smart meter (contador inteligente) in Portugal, an account on the [E-Redes Balcão Digital](https://balcaodigital.e-redes.pt) and the CPE of your meter (PT0002…, printed on your bill).

## Configuration

Open the **Configuration** tab and fill in your e-mail, password, CPE and the refresh interval (15 minutes minimum, one hour by default). Press **Test the E-Redes connection** to check the account. Then add the meter from the **Discovery** tab.

## Usage

The meter has three features: consumption of the last quarter-hour (kWh), average power (kW) and consumption of the day (kWh, day boundary at midnight in Portugal). Each quarter-hour is stored in the history with its own timestamp, even if E-Redes publishes it late.

## Scenes and dashboards

- **Trigger «New consumption data»**: fired after each refresh that brings new quarter-hours; variables: kWh, power, consumption today, number of quarter-hours.
- **Action «Refresh the consumption»**: fetches the data now; outputs: new quarter-hours, latest kWh, power.
- **Widget «Electricity consumption»**: power, consumption today, freshness of the data and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-e-redes-portugal/issues). Your password is only sent to E-Redes and stored by Gladys.
