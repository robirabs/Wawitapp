package com.wawitapp.ui.navigation

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ChatBubble
import androidx.compose.material.icons.filled.Forum
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.VolunteerActivism
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.toRoute
import com.wawitapp.ui.screens.AboutScreen
import com.wawitapp.ui.screens.ChatDetailScreen
import com.wawitapp.ui.screens.ChatListScreen
import com.wawitapp.ui.screens.CommunityWallScreen
import com.wawitapp.ui.screens.DonationsFeedScreen
import com.wawitapp.ui.screens.ForumsScreen
import com.wawitapp.ui.screens.LoginScreen
import com.wawitapp.ui.screens.ProfileScreen
import com.wawitapp.ui.screens.RegisterScreen
import com.wawitapp.ui.screens.SplashScreen
import com.wawitapp.ui.screens.WelcomeScreen
import com.wawitapp.ui.theme.BabyLavender
import com.wawitapp.ui.theme.BabyLavenderDark
import com.wawitapp.ui.theme.IosFontFamily
import com.wawitapp.ui.theme.PureWhite
import com.wawitapp.ui.theme.SecondaryGrayText
import com.wawitapp.ui.theme.SoftLavender
import com.wawitapp.viewmodel.AuthViewModel
import com.wawitapp.viewmodel.ChatViewModel
import com.wawitapp.viewmodel.CommunityViewModel
import com.wawitapp.viewmodel.DonationsViewModel
import com.wawitapp.viewmodel.ForumsViewModel
import kotlinx.serialization.Serializable

// =====================================================================
// RUTAS DE NAVEGACIÓN CON TIPADO SEGURO (Navigation Compose 2.8+)
// =====================================================================

@Serializable
object SplashRoute

@Serializable
object WelcomeRoute

@Serializable
object AboutRoute

@Serializable
object LoginRoute

@Serializable
object RegisterRoute

@Serializable
object MainScaffoldRoute

@Serializable
data class ChatDetailRoute(
    val roomId: String,
    val contactName: String,
    val coordinatingItemTitle: String
)

private enum class MainBottomTab(
    val label: String,
    val icon: ImageVector
) {
    DONATIONS("Donaciones", Icons.Default.VolunteerActivism),
    COMMUNITY("Comunidad", Icons.Default.Groups),
    FORUMS("Foros", Icons.Default.Forum),
    CHAT("Chat", Icons.Default.ChatBubble),
    PROFILE("Perfil", Icons.Default.Person)
}

@Composable
fun WawitappNavHost(
    navController: NavHostController = rememberNavController(),
    authViewModel: AuthViewModel = hiltViewModel(),
    donationsViewModel: DonationsViewModel = hiltViewModel(),
    communityViewModel: CommunityViewModel = hiltViewModel(),
    forumsViewModel: ForumsViewModel = hiltViewModel(),
    chatViewModel: ChatViewModel = hiltViewModel()
) {
    NavHost(
        navController = navController,
        startDestination = SplashRoute
    ) {
        composable<SplashRoute> {
            SplashScreen(
                onSplashFinished = {
                    navController.navigate(WelcomeRoute) {
                        popUpTo(SplashRoute) { inclusive = true }
                    }
                }
            )
        }

        composable<WelcomeRoute> {
            WelcomeScreen(
                onNavigateToLogin = { navController.navigate(LoginRoute) },
                onNavigateToRegister = { navController.navigate(RegisterRoute) },
                onNavigateToAbout = { navController.navigate(AboutRoute) },
                onQuickLocalAccess = {
                    authViewModel.quickLocalLogin {
                        navController.navigate(MainScaffoldRoute) {
                            popUpTo(WelcomeRoute) { inclusive = true }
                        }
                    }
                }
            )
        }

        composable<AboutRoute> {
            AboutScreen(
                onBackClick = { navController.popBackStack() }
            )
        }

        composable<LoginRoute> {
            LoginScreen(
                authViewModel = authViewModel,
                onBackClick = { navController.popBackStack() },
                onLoginSuccess = {
                    navController.navigate(MainScaffoldRoute) {
                        popUpTo(WelcomeRoute) { inclusive = true }
                    }
                },
                onNavigateToRegister = {
                    navController.navigate(RegisterRoute)
                }
            )
        }

        composable<RegisterRoute> {
            RegisterScreen(
                authViewModel = authViewModel,
                onBackClick = { navController.popBackStack() },
                onRegisterSuccess = {
                    navController.navigate(MainScaffoldRoute) {
                        popUpTo(WelcomeRoute) { inclusive = true }
                    }
                }
            )
        }

        composable<MainScaffoldRoute> {
            MainScaffold(
                authViewModel = authViewModel,
                donationsViewModel = donationsViewModel,
                communityViewModel = communityViewModel,
                forumsViewModel = forumsViewModel,
                chatViewModel = chatViewModel,
                onNavigateToChatDetail = { roomId, contactName, itemTitle ->
                    navController.navigate(
                        ChatDetailRoute(
                            roomId = roomId,
                            contactName = contactName,
                            coordinatingItemTitle = itemTitle
                        )
                    )
                },
                onNavigateToAbout = {
                    navController.navigate(AboutRoute)
                },
                onLogout = {
                    navController.navigate(WelcomeRoute) {
                        popUpTo(MainScaffoldRoute) { inclusive = true }
                    }
                }
            )
        }

        composable<ChatDetailRoute> { backStackEntry ->
            val route: ChatDetailRoute = backStackEntry.toRoute()
            ChatDetailScreen(
                roomId = route.roomId,
                contactName = route.contactName,
                coordinatingItemTitle = route.coordinatingItemTitle,
                chatViewModel = chatViewModel,
                onBackClick = { navController.popBackStack() }
            )
        }
    }
}

/**
 * Contenedor Principal con Barra de Navegación Inferior estilo iOS TabBar de 5 pestañas:
 * 1. Donaciones Cerca (`DonationsFeedScreen`)
 * 2. Comunidad Wawitapp (`CommunityWallScreen`)
 * 3. Foros de Apoyo (`ForumsScreen`)
 * 4. Chat Privado (`ChatListScreen`)
 * 5. Mi Perfil (`ProfileScreen`)
 */
@Composable
fun MainScaffold(
    authViewModel: AuthViewModel,
    donationsViewModel: DonationsViewModel,
    communityViewModel: CommunityViewModel,
    forumsViewModel: ForumsViewModel,
    chatViewModel: ChatViewModel,
    onNavigateToChatDetail: (roomId: String, contactName: String, coordinatingItemTitle: String) -> Unit,
    onNavigateToAbout: () -> Unit,
    onLogout: () -> Unit
) {
    var selectedTabIndex by rememberSaveable { mutableIntStateOf(0) }
    val tabs = MainBottomTab.entries

    Scaffold(
        bottomBar = {
            NavigationBar(
                containerColor = PureWhite,
                tonalElevation = 0.dp,
                modifier = Modifier.shadow(elevation = 10.dp)
            ) {
                tabs.forEachIndexed { index, tab ->
                    val isSelected = selectedTabIndex == index
                    NavigationBarItem(
                        selected = isSelected,
                        onClick = { selectedTabIndex = index },
                        icon = {
                            Icon(
                                imageVector = tab.icon,
                                contentDescription = tab.label
                            )
                        },
                        label = {
                            Text(
                                text = tab.label,
                                fontFamily = IosFontFamily,
                                fontSize = 11.sp,
                                letterSpacing = (-0.2).sp,
                                fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium
                            )
                        },
                        colors = NavigationBarItemDefaults.colors(
                            selectedIconColor = BabyLavenderDark,
                            selectedTextColor = BabyLavenderDark,
                            indicatorColor = SoftLavender,
                            unselectedIconColor = SecondaryGrayText,
                            unselectedTextColor = SecondaryGrayText
                        )
                    )
                }
            }
        }
    ) { innerPadding ->
        Box(
            modifier = Modifier.padding(innerPadding)
        ) {
            when (tabs[selectedTabIndex]) {
                MainBottomTab.DONATIONS -> {
                    DonationsFeedScreen(
                        donationsViewModel = donationsViewModel,
                        onContactDonor = { donationItem ->
                            val conversation = chatViewModel.startCoordinationForDonation(donationItem)
                            onNavigateToChatDetail(
                                conversation.id,
                                conversation.contactName,
                                conversation.coordinatingItemTitle
                            )
                        }
                    )
                }

                MainBottomTab.COMMUNITY -> {
                    CommunityWallScreen(
                        communityViewModel = communityViewModel
                    )
                }

                MainBottomTab.FORUMS -> {
                    ForumsScreen(
                        forumsViewModel = forumsViewModel
                    )
                }

                MainBottomTab.CHAT -> {
                    ChatListScreen(
                        chatViewModel = chatViewModel,
                        onOpenConversation = { conversation ->
                            onNavigateToChatDetail(
                                conversation.id,
                                conversation.contactName,
                                conversation.coordinatingItemTitle
                            )
                        }
                    )
                }

                MainBottomTab.PROFILE -> {
                    ProfileScreen(
                        authViewModel = authViewModel,
                        donationsViewModel = donationsViewModel,
                        forumsViewModel = forumsViewModel,
                        onNavigateToAbout = onNavigateToAbout,
                        onLogout = onLogout
                    )
                }
            }
        }
    }
}
