#pragma once
#include "CoreMinimal.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "Dom/JsonObject.h"
#include "InvocationCatalogSubsystem.generated.h"

UCLASS()
class ABYSSARIUM_API UInvocationCatalogSubsystem : public UGameInstanceSubsystem {
 GENERATED_BODY()
public:
 UFUNCTION(BlueprintCallable, Category="Invocation|Catalog")
 bool LoadCatalog(FString& Error);
 UFUNCTION(BlueprintPure, Category="Invocation|Catalog")
 int32 GetCount(const FString& Section) const;
 UFUNCTION(BlueprintPure, Category="Invocation|Catalog")
 bool HasId(const FString& Section, const FString& Id) const;
 bool GetRecipe(const FString& Id,FString& Station,TMap<FString,int32>& Inputs,TMap<FString,int32>& Outputs) const;
private:
 TSharedPtr<FJsonObject> CatalogRoot;
 TMap<FString,TSet<FString>> Ids;
};
