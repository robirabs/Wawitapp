package com.wawitapp.data.repository;

import dagger.internal.DaggerGenerated;
import dagger.internal.Factory;
import dagger.internal.QualifierMetadata;
import dagger.internal.ScopeMetadata;
import javax.annotation.processing.Generated;

@ScopeMetadata("javax.inject.Singleton")
@QualifierMetadata
@DaggerGenerated
@Generated(
    value = "dagger.internal.codegen.ComponentProcessor",
    comments = "https://dagger.dev"
)
@SuppressWarnings({
    "unchecked",
    "rawtypes",
    "KotlinInternal",
    "KotlinInternalInJava",
    "cast",
    "deprecation"
})
public final class ChatRepository_Factory implements Factory<ChatRepository> {
  @Override
  public ChatRepository get() {
    return newInstance();
  }

  public static ChatRepository_Factory create() {
    return InstanceHolder.INSTANCE;
  }

  public static ChatRepository newInstance() {
    return new ChatRepository();
  }

  private static final class InstanceHolder {
    private static final ChatRepository_Factory INSTANCE = new ChatRepository_Factory();
  }
}
