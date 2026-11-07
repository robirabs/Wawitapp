package com.wawitapp.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.wawitapp.data.model.ForumCategory
import com.wawitapp.data.model.ForumThread
import com.wawitapp.data.model.UserProfile
import com.wawitapp.data.repository.AuthRepository
import com.wawitapp.data.repository.ForumsRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import javax.inject.Inject

@HiltViewModel
class ForumsViewModel @Inject constructor(
    private val forumsRepository: ForumsRepository,
    private val authRepository: AuthRepository
) : ViewModel() {

    val currentUser: StateFlow<UserProfile?> = authRepository.currentUser
    val categories: List<ForumCategory> = forumsRepository.categories

    private val _searchQuery = MutableStateFlow("")
    val searchQuery: StateFlow<String> = _searchQuery.asStateFlow()

    private val _selectedCategoryId = MutableStateFlow<String?>(null)
    val selectedCategoryId: StateFlow<String?> = _selectedCategoryId.asStateFlow()

    val visibleThreads: StateFlow<List<ForumThread>> = combine(
        forumsRepository.threads,
        _searchQuery,
        _selectedCategoryId
    ) { threads, query, categoryId ->
        threads.filter { thread ->
            val matchesCategory = categoryId == null || thread.categoryId == categoryId
            val matchesQuery = query.isBlank() ||
                thread.title.contains(query, ignoreCase = true) ||
                thread.body.contains(query, ignoreCase = true)
            matchesCategory && matchesQuery
        }
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val pinnedRecipes: StateFlow<List<ForumThread>> = combine(
        forumsRepository.threads,
        _searchQuery
    ) { threads, _ ->
        threads.filter { it.isPinnedToProfile }
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    fun onSearchQueryChange(newQuery: String) {
        _searchQuery.value = newQuery
    }

    fun selectCategory(categoryId: String?) {
        _selectedCategoryId.value = categoryId
    }

    fun createThread(categoryId: String, title: String, body: String, isRecipe: Boolean) {
        val user = currentUser.value ?: return
        if (title.isBlank() || body.isBlank()) return
        forumsRepository.createThread(user, categoryId, title, body, isRecipe)
    }

    fun toggleThreadUpvote(threadId: String) {
        forumsRepository.toggleThreadUpvote(threadId)
    }

    fun togglePinRecipe(threadId: String) {
        forumsRepository.togglePinRecipe(threadId)
    }

    fun addReply(threadId: String, content: String) {
        val user = currentUser.value ?: return
        if (content.isBlank()) return
        forumsRepository.addReply(user, threadId, content)
    }

    fun toggleReplyUpvote(threadId: String, replyId: String) {
        forumsRepository.toggleReplyUpvote(threadId, replyId)
    }
}
