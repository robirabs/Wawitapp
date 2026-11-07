package com.wawitapp.ui.screens

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberDatePickerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import com.wawitapp.domain.util.BabyAgeValidator
import com.wawitapp.ui.theme.BabyLavender
import com.wawitapp.ui.theme.CharcoalText
import com.wawitapp.ui.theme.CoralHeart
import com.wawitapp.ui.theme.PureWhite
import com.wawitapp.ui.theme.SecondaryGrayText
import com.wawitapp.ui.theme.SoftLavender
import com.wawitapp.ui.theme.WawitappCard
import com.wawitapp.ui.theme.WawitappPrimaryButton
import com.wawitapp.ui.theme.WawitappTextField
import com.wawitapp.ui.theme.WawitappTopBar
import com.wawitapp.viewmodel.AuthViewModel
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneOffset

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun RegisterScreen(
    authViewModel: AuthViewModel,
    onBackClick: () -> Unit,
    onRegisterSuccess: () -> Unit
) {
    val uiState by authViewModel.uiState.collectAsState()

    var fullName by rememberSaveable { mutableStateOf("") }
    var email by rememberSaveable { mutableStateOf("") }
    var password by rememberSaveable { mutableStateOf("") }
    var passwordVisible by rememberSaveable { mutableStateOf(false) }
    var manualLocation by rememberSaveable { mutableStateOf("") }
    var babyBirthDateEpochDay by rememberSaveable { mutableStateOf<Long?>(null) }
    var acceptedCommunityRules by rememberSaveable { mutableStateOf(false) }
    var showDatePicker by remember { mutableStateOf(false) }

    val selectedBirthDate: LocalDate? = babyBirthDateEpochDay?.let { LocalDate.ofEpochDay(it) }
    val formattedBirthDate = selectedBirthDate?.let { BabyAgeValidator.formatBirthDateForDisplay(it) } ?: ""

    if (showDatePicker) {
        val datePickerState = rememberDatePickerState()
        DatePickerDialog(
            onDismissRequest = { showDatePicker = false },
            confirmButton = {
                TextButton(
                    onClick = {
                        datePickerState.selectedDateMillis?.let { millis ->
                            val pickedDate = Instant.ofEpochMilli(millis)
                                .atZone(ZoneOffset.UTC)
                                .toLocalDate()
                            babyBirthDateEpochDay = pickedDate.toEpochDay()
                        }
                        showDatePicker = false
                    }
                ) {
                    Text("Aceptar", color = BabyLavender, fontWeight = FontWeight.Bold)
                }
            },
            dismissButton = {
                TextButton(onClick = { showDatePicker = false }) {
                    Text("Cancelar", color = SecondaryGrayText)
                }
            }
        ) {
            DatePicker(state = datePickerState)
        }
    }

    Scaffold(
        topBar = {
            WawitappTopBar(
                title = "Crear Cuenta",
                onBackClick = onBackClick
            )
        },
        containerColor = PureWhite
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .verticalScroll(rememberScrollState())
                .padding(24.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            Text(
                text = "Crear Cuenta",
                style = MaterialTheme.typography.headlineMedium
            )

            Text(
                text = "Únete a la red solidaria para familias con bebés de 0 a 3 años. Sin GPS: tú decides qué barrio o ciudad compartir.",
                style = MaterialTheme.typography.bodyMedium.copy(color = SecondaryGrayText)
            )

            // 1. Nombre Completo
            WawitappTextField(
                value = fullName,
                onValueChange = {
                    fullName = it
                    authViewModel.clearMessages()
                },
                label = "Nombre Completo",
                placeholder = "Tu nombre",
                leadingIcon = {
                    Icon(Icons.Default.Person, contentDescription = null, tint = BabyLavender)
                }
            )

            // 2. Correo Electrónico
            WawitappTextField(
                value = email,
                onValueChange = {
                    email = it
                    authViewModel.clearMessages()
                },
                label = "Correo Electrónico",
                placeholder = "ejemplo@correo.com",
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                leadingIcon = {
                    Icon(Icons.Default.Email, contentDescription = null, tint = BabyLavender)
                }
            )

            // 3. Contraseña
            WawitappTextField(
                value = password,
                onValueChange = {
                    password = it
                    authViewModel.clearMessages()
                },
                label = "Contraseña",
                placeholder = "Mínimo 6 caracteres",
                visualTransformation = if (passwordVisible) {
                    VisualTransformation.None
                } else {
                    PasswordVisualTransformation()
                },
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
                leadingIcon = {
                    Icon(Icons.Default.Lock, contentDescription = null, tint = BabyLavender)
                },
                trailingIcon = {
                    IconButton(onClick = { passwordVisible = !passwordVisible }) {
                        Icon(
                            imageVector = if (passwordVisible) Icons.Default.VisibilityOff else Icons.Default.Visibility,
                            contentDescription = null,
                            tint = SecondaryGrayText
                        )
                    }
                }
            )

            // 4. Ubicación (Barrio / Ciudad) - Privacidad por Diseño (Sin GPS)
            WawitappTextField(
                value = manualLocation,
                onValueChange = {
                    manualLocation = it
                    authViewModel.clearMessages()
                },
                label = "Ubicación (Barrio / Ciudad)",
                placeholder = "Centro, Madrid",
                leadingIcon = {
                    Icon(Icons.Default.LocationOn, contentDescription = null, tint = BabyLavender)
                }
            )

            // 5. Fecha de nacimiento de tu bebé (DatePicker DD / MM / YYYY)
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { showDatePicker = true }
            ) {
                WawitappTextField(
                    value = formattedBirthDate,
                    onValueChange = {},
                    readOnly = true,
                    label = "Fecha de nacimiento de tu bebé",
                    placeholder = "DD / MM / YYYY",
                    leadingIcon = {
                        Icon(Icons.Default.CalendarMonth, contentDescription = null, tint = BabyLavender)
                    },
                    trailingIcon = {
                        TextButton(onClick = { showDatePicker = true }) {
                            Text("Elegir", color = BabyLavender, fontWeight = FontWeight.Bold)
                        }
                    }
                )
            }

            // Vista previa dinámica del modo según la regla de negocio de 36 meses
            if (selectedBirthDate != null) {
                WawitappCard(
                    containerColor = SoftLavender,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        Text(
                            text = BabyAgeValidator.getProfileModeBadgeText(selectedBirthDate),
                            style = MaterialTheme.typography.titleMedium.copy(color = CharcoalText)
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = if (BabyAgeValidator.isHistoricalMode(selectedBirthDate)) {
                                "Tu peque tiene 36 meses o más: tu perfil se creará en Modo Histórico (podrás ofrecer donaciones y compartir consejos, pero no solicitar artículos)."
                            } else {
                                "Tu peque tiene menos de 36 meses: tendrás Modo Activo con acceso completo para solicitar y publicar donaciones."
                            },
                            style = MaterialTheme.typography.bodyMedium.copy(color = SecondaryGrayText)
                        )
                    }
                }
            }

            // Checkbox obligatorio
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { acceptedCommunityRules = !acceptedCommunityRules }
                    .padding(vertical = 4.dp)
            ) {
                Checkbox(
                    checked = acceptedCommunityRules,
                    onCheckedChange = { acceptedCommunityRules = it },
                    colors = CheckboxDefaults.colors(
                        checkedColor = BabyLavender,
                        checkmarkColor = PureWhite
                    )
                )
                Text(
                    text = "Confirmo que soy padre/madre y acepto las normativas de la comunidad.",
                    style = MaterialTheme.typography.bodyMedium.copy(color = CharcoalText),
                    modifier = Modifier.padding(start = 6.dp)
                )
            }

            if (uiState.errorMessage != null) {
                Text(
                    text = uiState.errorMessage!!,
                    color = CoralHeart,
                    style = MaterialTheme.typography.bodyMedium
                )
            }

            Spacer(modifier = Modifier.height(6.dp))

            WawitappPrimaryButton(
                text = if (uiState.isLoading) "REGISTRANDO..." else "REGISTRARSE",
                enabled = !uiState.isLoading,
                onClick = {
                    authViewModel.register(
                        fullName = fullName,
                        email = email,
                        password = password,
                        manualLocation = manualLocation,
                        babyBirthDate = selectedBirthDate,
                        acceptedTerms = acceptedCommunityRules,
                        onSuccess = onRegisterSuccess
                    )
                }
            )
        }
    }
}
