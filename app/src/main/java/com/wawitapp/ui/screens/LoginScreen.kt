package com.wawitapp.ui.screens

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import com.wawitapp.ui.theme.BabyLavender
import com.wawitapp.ui.theme.BabyLavenderDark
import com.wawitapp.ui.theme.CoralHeart
import com.wawitapp.ui.theme.PureWhite
import com.wawitapp.ui.theme.SecondaryGrayText
import com.wawitapp.ui.theme.SoftLavender
import com.wawitapp.ui.theme.WawitappCard
import com.wawitapp.ui.theme.WawitappOutlinedButton
import com.wawitapp.ui.theme.WawitappPrimaryButton
import com.wawitapp.ui.theme.WawitappTextField
import com.wawitapp.ui.theme.WawitappTopBar
import com.wawitapp.viewmodel.AuthViewModel

@Composable
fun LoginScreen(
    authViewModel: AuthViewModel,
    onBackClick: () -> Unit,
    onLoginSuccess: () -> Unit,
    onNavigateToRegister: () -> Unit
) {
    val uiState by authViewModel.uiState.collectAsState()
    var email by rememberSaveable { mutableStateOf("maria.lopez@wawitapp.es") }
    var password by rememberSaveable { mutableStateOf("123456") }
    var passwordVisible by rememberSaveable { mutableStateOf(false) }

    Scaffold(
        topBar = {
            WawitappTopBar(
                title = "Iniciar Sesión",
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
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            Spacer(modifier = Modifier.height(6.dp))

            Text(
                text = "¡Hola de nuevo!",
                style = MaterialTheme.typography.displayLarge
            )

            Text(
                text = "Ingresa tus datos para continuar (Modo Local preconfigurado).",
                style = MaterialTheme.typography.bodyLarge.copy(color = SecondaryGrayText)
            )

            Spacer(modifier = Modifier.height(6.dp))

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

            WawitappTextField(
                value = password,
                onValueChange = {
                    password = it
                    authViewModel.clearMessages()
                },
                label = "Contraseña",
                placeholder = "••••••••",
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
                            contentDescription = if (passwordVisible) "Ocultar contraseña" else "Mostrar contraseña",
                            tint = SecondaryGrayText
                        )
                    }
                }
            )

            Text(
                text = "¿Olvidaste tu contraseña?",
                color = BabyLavenderDark,
                fontWeight = FontWeight.SemiBold,
                modifier = Modifier
                    .align(Alignment.End)
                    .clickable { authViewModel.sendPasswordReset(email) }
                    .padding(vertical = 4.dp)
            )

            if (uiState.errorMessage != null) {
                Text(
                    text = uiState.errorMessage!!,
                    color = CoralHeart,
                    style = MaterialTheme.typography.bodyMedium
                )
            }

            if (uiState.infoMessage != null) {
                WawitappCard(containerColor = SoftLavender, modifier = Modifier.fillMaxWidth()) {
                    Text(
                        text = uiState.infoMessage!!,
                        style = MaterialTheme.typography.bodyMedium,
                        modifier = Modifier.padding(12.dp)
                    )
                }
            }

            Spacer(modifier = Modifier.height(6.dp))

            WawitappPrimaryButton(
                text = if (uiState.isLoading) "INGRESANDO..." else "INGRESAR",
                enabled = !uiState.isLoading,
                onClick = {
                    authViewModel.login(
                        email = email,
                        password = password,
                        onSuccess = onLoginSuccess
                    )
                }
            )

            WawitappOutlinedButton(
                text = "ENTRAR COMO DEMO HISTÓRICO (≥ 3 AÑOS)",
                onClick = {
                    authViewModel.login(
                        email = "carmen.historico@wawitapp.es",
                        password = "123456",
                        onSuccess = onLoginSuccess
                    )
                }
            )

            Spacer(modifier = Modifier.height(6.dp))

            Text(
                text = "¿Aún no tienes cuenta? Regístrate gratis",
                color = BabyLavenderDark,
                fontWeight = FontWeight.SemiBold,
                modifier = Modifier
                    .align(Alignment.CenterHorizontally)
                    .clickable(onClick = onNavigateToRegister)
                    .padding(8.dp)
            )
        }
    }
}
