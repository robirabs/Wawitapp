package com.wawitapp.ui.theme

import androidx.compose.material3.Typography
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

/**
 * Tipografía inspirada en iOS Human Interface Guidelines (SF Pro Display / SF Pro Text):
 * - Tracking (letterSpacing) ligeramente negativo en títulos y encabezados para lograr
 *   la apariencia limpia, compacta y moderna de las aplicaciones nativas de iPhone.
 * - Jerarquía clara de pesos (Bold / SemiBold / Medium / Normal).
 */
val IosFontFamily = FontFamily.SansSerif

val WawitappTypography = Typography(
    // iOS Large Title (34sp, Bold, tight tracking)
    displayLarge = TextStyle(
        fontFamily = IosFontFamily,
        fontWeight = FontWeight.Bold,
        fontSize = 34.sp,
        lineHeight = 40.sp,
        letterSpacing = (-0.8).sp,
        color = CharcoalText
    ),
    // iOS Title 1 (28sp, Bold)
    headlineLarge = TextStyle(
        fontFamily = IosFontFamily,
        fontWeight = FontWeight.Bold,
        fontSize = 28.sp,
        lineHeight = 34.sp,
        letterSpacing = (-0.6).sp,
        color = CharcoalText
    ),
    // iOS Title 2 (22sp, Bold)
    headlineMedium = TextStyle(
        fontFamily = IosFontFamily,
        fontWeight = FontWeight.Bold,
        fontSize = 22.sp,
        lineHeight = 28.sp,
        letterSpacing = (-0.45).sp,
        color = CharcoalText
    ),
    // iOS Title 3 (19sp, SemiBold)
    titleLarge = TextStyle(
        fontFamily = IosFontFamily,
        fontWeight = FontWeight.SemiBold,
        fontSize = 19.sp,
        lineHeight = 24.sp,
        letterSpacing = (-0.38).sp,
        color = CharcoalText
    ),
    // iOS Headline (16.5sp, SemiBold)
    titleMedium = TextStyle(
        fontFamily = IosFontFamily,
        fontWeight = FontWeight.SemiBold,
        fontSize = 16.sp,
        lineHeight = 21.sp,
        letterSpacing = (-0.32).sp,
        color = CharcoalText
    ),
    // iOS Body (16sp, Normal, clean negative tracking)
    bodyLarge = TextStyle(
        fontFamily = IosFontFamily,
        fontWeight = FontWeight.Normal,
        fontSize = 16.sp,
        lineHeight = 22.sp,
        letterSpacing = (-0.28).sp,
        color = CharcoalText
    ),
    // iOS Subheadline / Callout (14sp)
    bodyMedium = TextStyle(
        fontFamily = IosFontFamily,
        fontWeight = FontWeight.Normal,
        fontSize = 14.sp,
        lineHeight = 19.sp,
        letterSpacing = (-0.2).sp,
        color = CharcoalText
    ),
    // iOS Footnote / Caption (12sp)
    bodySmall = TextStyle(
        fontFamily = IosFontFamily,
        fontWeight = FontWeight.Medium,
        fontSize = 12.sp,
        lineHeight = 16.sp,
        letterSpacing = (-0.1).sp,
        color = SecondaryGrayText
    ),
    // Botones y etiquetas estilo iOS
    labelLarge = TextStyle(
        fontFamily = IosFontFamily,
        fontWeight = FontWeight.SemiBold,
        fontSize = 16.sp,
        lineHeight = 20.sp,
        letterSpacing = (-0.25).sp
    )
)
