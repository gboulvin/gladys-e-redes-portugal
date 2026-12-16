# E-Redes (Portugal)

Consumo eléctrico cuarto-horario de los contadores portugueses E-Redes.

## Requisitos

Necesita un contador inteligente (contador inteligente) en Portugal, una cuenta en el [Balcão Digital de E-Redes](https://balcaodigital.e-redes.pt) y el CPE de su contador (PT0002…, indicado en la factura).

## Configuración

Abra la pestaña **Configuración** e introduzca su correo, contraseña, CPE y el intervalo de actualización (mínimo 15 minutos, una hora por defecto). Pulse **Probar la conexión con E-Redes** para comprobar la cuenta. Después añada el contador desde la pestaña **Descubrimiento**.

## Uso

El contador ofrece tres valores: consumo del último cuarto de hora (kWh), potencia media (kW) y consumo del día (kWh, el día cambia a medianoche hora de Portugal). Cada cuarto de hora se guarda en el historial con su propia fecha, aunque E-Redes lo publique con retraso.

## Escenas y paneles

- **Disparador «Nuevos datos de consumo»**: se emite tras cada actualización que trae nuevos cuartos de hora; variables: kWh, potencia, consumo de hoy, número de cuartos de hora.
- **Acción «Actualizar el consumo»**: obtiene los datos ahora; salidas: cuartos de hora nuevos, último kWh, potencia.
- **Widget «Consumo eléctrico»**: potencia, consumo de hoy, actualidad de los datos y un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-e-redes-portugal/issues). Su contraseña solo se envía a E-Redes y la almacena Gladys.
