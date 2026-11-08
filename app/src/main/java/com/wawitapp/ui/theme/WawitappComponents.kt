package com.wawitapp.ui.theme

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBackIos
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.KeyboardArrowDown
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ElevatedCard
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.wawitapp.R
import com.wawitapp.domain.util.WorldCitiesCatalog

/**
 * Botón principal tipo píldora (`RoundedCornerShape(50)`) con fondo `#B59AE1`,
 * sombra suave estilo iOS y tipografía SF-style.
 */
@Composable
fun WawitappPrimaryButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true
) {
    Button(
        onClick = onClick,
        enabled = enabled,
        shape = RoundedCornerShape(50),
        elevation = ButtonDefaults.buttonElevation(
            defaultElevation = 3.dp,
            pressedElevation = 1.dp,
            disabledElevation = 0.dp
        ),
        colors = ButtonDefaults.buttonColors(
            containerColor = BabyLavender,
            contentColor = PureWhite,
            disabledContainerColor = BabyLavender.copy(alpha = 0.42f),
            disabledContentColor = PureWhite.copy(alpha = 0.85f)
        ),
        contentPadding = PaddingValues(vertical = 14.dp, horizontal = 24.dp),
        modifier = modifier
            .fillMaxWidth()
            .height(52.dp)
    ) {
        Text(
            text = text,
            fontFamily = IosFontFamily,
            fontWeight = FontWeight.SemiBold,
            letterSpacing = (-0.25).sp,
            fontSize = 16.sp,
            color = PureWhite
        )
    }
}

/**
 * Botón secundario tipo píldora con borde lavanda (`#B59AE1`) y estética iOS.
 */
@Composable
fun WawitappOutlinedButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true
) {
    OutlinedButton(
        onClick = onClick,
        enabled = enabled,
        shape = RoundedCornerShape(50),
        border = BorderStroke(1.8.dp, BabyLavender),
        colors = ButtonDefaults.outlinedButtonColors(
            containerColor = SoftLavender.copy(alpha = 0.35f),
            contentColor = BabyLavenderDark
        ),
        contentPadding = PaddingValues(vertical = 14.dp, horizontal = 24.dp),
        modifier = modifier
            .fillMaxWidth()
            .height(52.dp)
    ) {
        Text(
            text = text,
            fontFamily = IosFontFamily,
            fontWeight = FontWeight.SemiBold,
            letterSpacing = (-0.25).sp,
            fontSize = 16.sp,
            color = BabyLavenderDark
        )
    }
}

/**
 * Campo de texto estilo iOS con bordes redondeados (`14.dp`) y fondo gris suave sin bordes agresivos.
 */
@Composable
fun WawitappTextField(
    value: String,
    onValueChange: (String) -> Unit,
    placeholder: String,
    modifier: Modifier = Modifier,
    label: String? = null,
    singleLine: Boolean = true,
    readOnly: Boolean = false,
    visualTransformation: VisualTransformation = VisualTransformation.None,
    keyboardOptions: KeyboardOptions = KeyboardOptions.Default,
    leadingIcon: @Composable (() -> Unit)? = null,
    trailingIcon: @Composable (() -> Unit)? = null
) {
    OutlinedTextField(
        value = value,
        onValueChange = onValueChange,
        label = label?.let {
            {
                Text(
                    text = it,
                    color = SecondaryGrayText,
                    fontFamily = IosFontFamily,
                    letterSpacing = (-0.2).sp
                )
            }
        },
        placeholder = {
            Text(
                text = placeholder,
                color = SecondaryGrayText.copy(alpha = 0.8f),
                fontFamily = IosFontFamily,
                letterSpacing = (-0.2).sp
            )
        },
        singleLine = singleLine,
        readOnly = readOnly,
        visualTransformation = visualTransformation,
        keyboardOptions = keyboardOptions,
        leadingIcon = leadingIcon,
        trailingIcon = trailingIcon,
        shape = RoundedCornerShape(14.dp),
        colors = OutlinedTextFieldDefaults.colors(
            focusedContainerColor = SoftLavender.copy(alpha = 0.45f),
            unfocusedContainerColor = UltraLightGray,
            disabledContainerColor = UltraLightGray,
            focusedBorderColor = BabyLavender,
            unfocusedBorderColor = Color.Transparent,
            focusedTextColor = CharcoalText,
            unfocusedTextColor = CharcoalText,
            cursorColor = BabyLavender
        ),
        modifier = modifier.fillMaxWidth()
    )
}

/**
 * Selector autocompletable de ciudades del mundo:
 * - A medida que el usuario escribe (ej. "majadahond"), despliega las coincidencias reales
 *   (ej. "Majadahonda, Madrid").
 * - Solo valida la ubicación cuando el usuario hace clic en una opción existente del catálogo,
 *   impidiendo ingresar ciudades inventadas.
 */
@Composable
fun WawitappCityAutocompleteField(
    query: String,
    onQueryChange: (String) -> Unit,
    onCitySelected: (String) -> Unit,
    modifier: Modifier = Modifier,
    label: String = "Ubicación (Ciudad / Municipio)"
) {
    var showSuggestions by remember { mutableStateOf(false) }
    val isCityValidated = remember(query) { WorldCitiesCatalog.isValidCity(query) }
    val matchingCities = remember(query) { WorldCitiesCatalog.searchCities(query, limit = 8) }

    Column(modifier = modifier.fillMaxWidth()) {
        WawitappTextField(
            value = query,
            onValueChange = { newText ->
                onQueryChange(newText)
                showSuggestions = true
            },
            label = label,
            placeholder = "Escribe tu ciudad (ej. Majadahonda, Madrid)",
            leadingIcon = {
                Icon(
                    imageVector = Icons.Default.LocationOn,
                    contentDescription = null,
                    tint = if (isCityValidated) ActiveGreenBadge else BabyLavender
                )
            },
            trailingIcon = {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    if (isCityValidated) {
                        Icon(
                            imageVector = Icons.Default.CheckCircle,
                            contentDescription = "Ciudad verificada",
                            tint = ActiveGreenBadge,
                            modifier = Modifier.size(20.dp)
                        )
                        Spacer(modifier = Modifier.width(4.dp))
                    }
                    if (query.isNotEmpty()) {
                        IconButton(
                            onClick = {
                                onQueryChange("")
                                showSuggestions = true
                            },
                            modifier = Modifier.size(28.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Default.Close,
                                contentDescription = "Limpiar ciudad",
                                tint = SecondaryGrayText,
                                modifier = Modifier.size(16.dp)
                            )
                        }
                    } else {
                        IconButton(
                            onClick = { showSuggestions = !showSuggestions },
                            modifier = Modifier.size(28.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Default.KeyboardArrowDown,
                                contentDescription = "Ver ciudades",
                                tint = SecondaryGrayText
                            )
                        }
                    }
                }
            }
        )

        if (!isCityValidated && query.isNotBlank()) {
            Text(
                text = "Selecciona una ciudad de la lista inferior para validarla:",
                style = MaterialTheme.typography.bodySmall.copy(
                    color = BabyLavenderDark,
                    fontWeight = FontWeight.SemiBold
                ),
                modifier = Modifier.padding(start = 6.dp, top = 4.dp)
            )
        }

        if ((showSuggestions && !isCityValidated) || (showSuggestions && query.isBlank())) {
            WawitappCard(
                containerColor = PureWhite,
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 6.dp)
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .heightIn(max = 240.dp)
                ) {
                    if (matchingCities.isEmpty()) {
                        Text(
                            text = "No se encontraron ciudades con \"$query\". Intenta con otra ciudad real.",
                            style = MaterialTheme.typography.bodyMedium.copy(color = CoralHeart),
                            modifier = Modifier.padding(14.dp)
                        )
                    } else {
                        matchingCities.forEachIndexed { index, cityOption ->
                            if (index > 0) {
                                HorizontalDivider(color = UltraLightGray)
                            }
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable {
                                        onCitySelected(cityOption)
                                        showSuggestions = false
                                    }
                                    .padding(horizontal = 14.dp, vertical = 11.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Default.LocationOn,
                                    contentDescription = null,
                                    tint = BabyLavenderDark,
                                    modifier = Modifier.size(17.dp)
                                )
                                Spacer(modifier = Modifier.width(10.dp))
                                Text(
                                    text = cityOption,
                                    style = MaterialTheme.typography.bodyMedium.copy(
                                        color = CharcoalText,
                                        fontWeight = FontWeight.Medium
                                    )
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

/**
 * Tarjeta (`ElevatedCard`) con esquinas redondeadas estilo iOS (`18.dp`) y elevación sutil (`2.dp`).
 */
@Composable
fun WawitappCard(
    modifier: Modifier = Modifier,
    containerColor: Color = PureWhite,
    onClick: (() -> Unit)? = null,
    content: @Composable () -> Unit
) {
    if (onClick != null) {
        ElevatedCard(
            onClick = onClick,
            shape = RoundedCornerShape(18.dp),
            colors = CardDefaults.elevatedCardColors(containerColor = containerColor),
            elevation = CardDefaults.elevatedCardElevation(defaultElevation = 2.dp),
            modifier = modifier
        ) {
            content()
        }
    } else {
        ElevatedCard(
            shape = RoundedCornerShape(18.dp),
            colors = CardDefaults.elevatedCardColors(containerColor = containerColor),
            elevation = CardDefaults.elevatedCardElevation(defaultElevation = 2.dp),
            modifier = modifier
        ) {
            content()
        }
    }
}

/**
 * Cabecera superior compacta estilo iOS NavigationBar en Lavanda Bebé (`#B59AE1`).
 * Reduce el espacio vertical sobrante para ofrecer un encabezado limpio y proporcionado.
 */
@Composable
fun WawitappTopBar(
    title: String,
    onBackClick: (() -> Unit)? = null,
    actions: @Composable RowScope.() -> Unit = {}
) {
    Surface(
        color = BabyLavender,
        shadowElevation = 2.dp,
        modifier = Modifier.fillMaxWidth()
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .statusBarsPadding()
                .height(46.dp)
                .padding(horizontal = 8.dp)
        ) {
            if (onBackClick != null) {
                IconButton(
                    onClick = onBackClick,
                    modifier = Modifier.align(Alignment.CenterStart)
                ) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Filled.ArrowBackIos,
                        contentDescription = "Volver",
                        tint = PureWhite,
                        modifier = Modifier.size(20.dp)
                    )
                }
            }

            Text(
                text = title,
                color = PureWhite,
                fontFamily = IosFontFamily,
                fontWeight = FontWeight.SemiBold,
                letterSpacing = (-0.4).sp,
                fontSize = 17.sp,
                modifier = Modifier.align(Alignment.Center)
            )

            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.End,
                modifier = Modifier.align(Alignment.CenterEnd),
                content = actions
            )
        }
    }
}

/**
 * Imagotipo oficial de Wawitapp en gran formato, SIN círculo blanco alrededor,
 * recortado limpiamente con esquinas squircle estilo iOS (`22%` del tamaño).
 */
@Composable
fun WawitappIsotype(
    size: Dp = 190.dp,
    modifier: Modifier = Modifier
) {
    val cornerRadius = size * 0.22f
    Image(
        painter = painterResource(id = R.drawable.wawitapp_isotype),
        contentDescription = "Imagotipo oficial de Wawitapp",
        contentScale = ContentScale.Fit,
        modifier = modifier
            .size(size)
            .shadow(
                elevation = 14.dp,
                shape = RoundedCornerShape(cornerRadius),
                ambientColor = BabyLavenderDark.copy(alpha = 0.35f),
                spotColor = BabyLavenderDark.copy(alpha = 0.35f)
            )
            .clip(RoundedCornerShape(cornerRadius))
    )
}
