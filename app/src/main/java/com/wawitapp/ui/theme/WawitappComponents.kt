package com.wawitapp.ui.theme

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBackIos
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CenterAlignedTopAppBar
import androidx.compose.material3.ElevatedCard
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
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
            .height(54.dp)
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
            .height(54.dp)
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
 * Cabecera superior centrada estilo iOS NavigationBar en Lavanda Bebé (`#B59AE1`).
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun WawitappTopBar(
    title: String,
    onBackClick: (() -> Unit)? = null,
    actions: @Composable RowScope.() -> Unit = {}
) {
    CenterAlignedTopAppBar(
        title = {
            Text(
                text = title,
                color = PureWhite,
                fontFamily = IosFontFamily,
                fontWeight = FontWeight.SemiBold,
                letterSpacing = (-0.4).sp,
                fontSize = 18.sp
            )
        },
        navigationIcon = {
            if (onBackClick != null) {
                IconButton(onClick = onBackClick) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Filled.ArrowBackIos,
                        contentDescription = "Volver",
                        tint = PureWhite
                    )
                }
            }
        },
        actions = actions,
        colors = TopAppBarDefaults.centerAlignedTopAppBarColors(
            containerColor = BabyLavender,
            titleContentColor = PureWhite,
            navigationIconContentColor = PureWhite,
            actionIconContentColor = PureWhite
        )
    )
}

/**
 * Imagotipo oficial de Wawitapp en gran formato, SIN círculo blanco alrededor,
 * recortado limpiamente con esquinas squircle estilo iOS (`24%` del tamaño).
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
