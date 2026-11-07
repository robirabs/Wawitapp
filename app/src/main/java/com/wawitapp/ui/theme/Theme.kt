package com.wawitapp.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable

private val WawitappLightColorScheme = lightColorScheme(
    primary = BabyLavender,
    onPrimary = PureWhite,
    primaryContainer = SoftLavender,
    onPrimaryContainer = CharcoalText,
    secondary = BabyLavender,
    onSecondary = PureWhite,
    secondaryContainer = SoftLavender,
    onSecondaryContainer = CharcoalText,
    background = PureWhite,
    onBackground = CharcoalText,
    surface = PureWhite,
    onSurface = CharcoalText,
    surfaceVariant = UltraLightGray,
    onSurfaceVariant = SecondaryGrayText,
    error = CoralHeart,
    onError = PureWhite
)

@Composable
fun WawitappTheme(
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = WawitappLightColorScheme,
        typography = WawitappTypography,
        content = content
    )
}
