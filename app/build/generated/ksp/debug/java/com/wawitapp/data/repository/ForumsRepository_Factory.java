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
public final class ForumsRepository_Factory implements Factory<ForumsRepository> {
  @Override
  public ForumsRepository get() {
    return newInstance();
  }

  public static ForumsRepository_Factory create() {
    return InstanceHolder.INSTANCE;
  }

  public static ForumsRepository newInstance() {
    return new ForumsRepository();
  }

  private static final class InstanceHolder {
    private static final ForumsRepository_Factory INSTANCE = new ForumsRepository_Factory();
  }
}
