# Power Apps y Power Automate

Fórmulas y expresiones principales. La app usa `;` y `;;` como separadores porque se editó con el navegador en español.

## App: botón "Solicitar crédito" (OnSelect)

```
With(
    {
        cliente: cmbCliente.Selected;
        monto: IfError(Value(txtMonto.Text); 0)
    };
    If(
        IsBlank(cliente.ID);
        Notify("Selecciona un cliente"; NotificationType.Warning);
        !IsMatch(cliente.Title; "^[0-9]+$");
        Notify("El DNI debe ser numérico"; NotificationType.Error);
        monto <= 0;
        Notify("El monto debe ser mayor que cero"; NotificationType.Error);
        Set(varProcesando; true);;
        Set(
            varSolicitud;
            IfError(
                Patch(
                    Solicitudes_Credito;
                    Defaults(Solicitudes_Credito);
                    {
                        Cliente: {Id: cliente.ID; Value: cliente.Nombre};
                        Monto: monto;
                        Estado: {Value: "Pendiente"};
                        Procesado: false;
                        ApiRetries: 0
                    }
                );
                Notify("No se pudo guardar: " & FirstError.Message; NotificationType.Error);;
                Blank()
            )
        );;
        If(
            !IsBlank(varSolicitud.ID);
            Notify("Solicitud guardada. Evaluando el riesgo..."; NotificationType.Information);;
            Set(
                varResultado;
                IfError(
                    CreditoExpressAPI.ProcesarCredito(
                        Text(varSolicitud.ID);
                        cliente.Title;
                        monto;
                        {callbackUrl: fxCallbackUrl}
                    );
                    Notify("La evaluación falló: " & FirstError.Message; NotificationType.Error);;
                    Blank()
                )
            );;
            If(
                !IsBlank(varResultado.finalStatus);
                Switch(
                    varResultado.finalStatus;
                    "Aprobado";
                    Notify("Crédito aprobado. Score: " & varResultado.score; NotificationType.Success);
                    "Rechazado";
                    Notify("Crédito rechazado. Score: " & varResultado.score; NotificationType.Error);
                    Notify("Crédito en observación. Score: " & varResultado.score; NotificationType.Warning)
                );;
                Reset(txtMonto)
            );;
            Refresh(Solicitudes_Credito)
        );;
        Set(varProcesando; false)
    )
)
```

`cliente.Title` es el DNI: `Title` es el nombre interno de esa columna en `Clientes_DB`.
`fxCallbackUrl` es una fórmula con nombre que guarda la dirección del Flujo B. No se publica porque es secreta.

## App: historial (Items de la galería)

```
Filter(Solicitudes_Credito; Procesado = false)
```

## Flujo A: generar folio

Desencadenador de SharePoint: "Cuando se crea un elemento". Genera `Folio` y reenvía `Monto` sin cambios, porque es obligatorio:

```
concat('CR-', formatDateTime(utcNow(), 'yyyy'), '-', formatNumber(triggerOutputs()?['body/ID'], '000'))
```

## Flujo B: recibir resultado

Desencadenador: "Cuando se recibe una solicitud HTTP". Luego obtiene el elemento y lo actualiza:

| Columna | Expresión |
|---|---|
| Identificador | `int(triggerBody()?['ticketId'])` |
| Score | `triggerBody()?['score']` |
| Estado | `if(equals(triggerBody()?['score'], null), 'Pendiente', coalesce(triggerBody()?['finalStatus'], 'Observado'))` |
| FechaRespuesta | `utcNow()` |
| Procesado | `not(equals(triggerBody()?['score'], null))` |
| CallbackResult | `string(triggerBody())` |
| ApiRetries | `if(equals(triggerBody()?['score'], null), add(coalesce(outputs('Obtener_elemento')?['body/ApiRetries'], 0), 1), coalesce(outputs('Obtener_elemento')?['body/ApiRetries'], 0))` |
