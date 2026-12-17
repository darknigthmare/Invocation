#include "InvocationCatalogSubsystem.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

bool UInvocationCatalogSubsystem::LoadCatalog(FString& Error) {
 Error.Reset();
 FString Text;
 if (!FFileHelper::LoadFileToString(Text, *FPaths::Combine(FPaths::ProjectContentDir(), TEXT("Data/catalog.json")))) {
  Error = TEXT("Catalog missing: run tools/export_unreal_catalog.py"); return false;
 }
 TSharedPtr<FJsonObject> Root;
 if (!FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text), Root) || !Root.IsValid()) {
  Error = TEXT("Invalid catalog JSON"); return false;
 }
 double Version = 0;
 if (!Root->TryGetNumberField(TEXT("version"), Version) || Version != 1) {
  Error = TEXT("Unsupported catalog version"); return false;
 }
 TMap<FString,TSet<FString>> Pending;
 for (const FString& Section : {FString(TEXT("ingredients")), FString(TEXT("creatures")), FString(TEXT("abilities")), FString(TEXT("recipes")), FString(TEXT("profiles")), FString(TEXT("rigs")), FString(TEXT("packs"))}) {
  const TArray<TSharedPtr<FJsonValue>>* Rows = nullptr;
  if (!Root->TryGetArrayField(Section, Rows) || !Rows || Rows->IsEmpty()) {
   Error = TEXT("Missing section: ") + Section; return false;
  }
  TSet<FString>& Set = Pending.Add(Section);
  for (const auto& Row : *Rows) {
   const TSharedPtr<FJsonObject>* Object = nullptr;
   FString Id;
   if (!Row.IsValid() || !Row->TryGetObject(Object) || !Object || !Object->IsValid() || !(*Object)->TryGetStringField(TEXT("id"), Id) || Id.IsEmpty() || Set.Contains(Id)) {
    Error = TEXT("Invalid or duplicate ID in ") + Section; return false;
   }
   Set.Add(Id);
  }
 }
 for (const auto& Pair : {TPair<FString,FString>(TEXT("ingredients"),TEXT("profiles")), TPair<FString,FString>(TEXT("creatures"),TEXT("rigs"))}) {
  const auto& A = Pending.FindChecked(Pair.Key);
  const auto& B = Pending.FindChecked(Pair.Value);
  if (A.Num()!=B.Num()) { Error=TEXT("Profile count mismatch"); return false; }
  for (const FString& Id : A) if (!B.Contains(Id)) { Error=TEXT("Missing profile: ")+Id; return false; }
 }
 CatalogRoot = Root;
 Ids = MoveTemp(Pending);
 return true;
}
int32 UInvocationCatalogSubsystem::GetCount(const FString& Section) const {
 const auto* Set = Ids.Find(Section); return Set ? Set->Num() : 0;
}
bool UInvocationCatalogSubsystem::HasId(const FString& Section,const FString& Id) const {
 const auto* Set = Ids.Find(Section); return Set && Set->Contains(Id);
}

bool UInvocationCatalogSubsystem::GetRecipe(const FString& Id,FString& Station,TMap<FString,int32>& Inputs,TMap<FString,int32>& Outputs) const {
 if(!CatalogRoot.IsValid() || !HasId(TEXT("recipes"),Id)) return false;
 for(const auto& Row:CatalogRoot->GetArrayField(TEXT("recipes"))) {
  const auto Obj=Row->AsObject();
  if(Obj->GetStringField(TEXT("id"))!=Id) continue;
  FString S;
  TMap<FString,int32> In,Out;
  if(!Obj->TryGetStringField(TEXT("station"),S)||S.IsEmpty()) return false;
  auto Read=[&](const FString& Field,TMap<FString,int32>& Dest){
   const TSharedPtr<FJsonObject>* Map=nullptr;
   if(!Obj->TryGetObjectField(Field,Map)||!Map||!Map->IsValid()||(*Map)->Values.IsEmpty()) return false;
   for(const auto& P:(*Map)->Values) {
    double N=0;
    if(!HasId(TEXT("ingredients"),P.Key)||!P.Value->TryGetNumber(N)||N<1||N>MAX_int32||N!=static_cast<int32>(N)) return false;
    Dest.Add(P.Key,static_cast<int32>(N));
   }
   return true;
  };
  if(!Read(TEXT("inputs"),In)||!Read(TEXT("outputs"),Out)) return false;
  Station=S; Inputs=MoveTemp(In); Outputs=MoveTemp(Out); return true;
 }
 return false;
}
